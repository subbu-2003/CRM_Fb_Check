import { getHospitalAddress } from "./hospitalAddress";
import { BASE_URL } from "../Axios";
import { generatePrintableHeader } from "./generatePrintableHeader";
import instance from "../Axios";

export const printSalesOrderInvoice = async ({
  salesOrder,
  applyGST = false,
  applyDiscount = false,
  applyRoundOff = false,
  discount = 0,
  discountType = "amount",
  totals = {},
  mode = "print", // reserved for future use
}) => {
  try {
    await getHospitalAddress();

    const branchDetails = JSON.parse(localStorage.getItem("branchDetails") || "{}");
    const industryId = branchDetails?.industryId || branchDetails?.id || 1; // ← add this



    // ── Fetch Terms & Conditions ────────────────────────────────────
// ── Fetch Terms & Conditions ────────────────────────────────────
let termsAndConditions = [];
let termsTypes = [];

try {
  const [termsRes, termsTypesRes] = await Promise.all([
    instance.get(`/TermsAndCondition/industry/${industryId}`),
    instance.get(`/Termstype/industry/${industryId}`)
  ]);

  if (termsRes?.data) {
    termsAndConditions = termsRes.data;
  }

  if (termsTypesRes?.data) {
    termsTypes = termsTypesRes.data;
  }

} catch (termsErr) {
  console.warn("Could not fetch terms:", termsErr);
}
// Find the "Invoice" terms type ID dynamically (like leadStatuses pattern)
const invoiceTermsType = termsTypes.find(
  (t) => t.termstypeName?.toLowerCase() === "salesorder" && t.isActive
);

const invoiceTerms = invoiceTermsType
  ? termsAndConditions.find(
      (t) =>
        Number(t.termsTypeId) === Number(invoiceTermsType.termstypeId) &&
        t.isActive
    )
  : null;

  const termsLines = invoiceTerms?.termsContent
  ? invoiceTerms.termsContent
      .split("\n")
      .filter(line => line.trim() !== "")
      .map(line => `<li>${line.replace(/^\d+\.\s*/, "").trim()}</li>`)
      .join("")
  : `
      <li>Delivery as per agreed schedule</li>
      <li>Goods once sold will not be taken back</li>
      <li>Subject to jurisdiction</li>
    `;


    const logoPath = localStorage.getItem("industryLogo") || "";
    const logoUrl = logoPath ? `${BASE_URL}${logoPath}` : "";

    const getProperty = (obj, ...keys) => {
      for (const key of keys) {
        if (obj?.[key]) return obj[key];
      }
      return "";
    };

    const companyName  = getProperty(branchDetails, "industryName", "branchName", "name", "companyName");
    const addressLine1 = getProperty(branchDetails, "addressLine1", "address", "addressLine");
    const addressLine2 = getProperty(branchDetails, "addressLine2", "addressLine_2");
    const city         = getProperty(branchDetails, "city");
    const postalCode   = getProperty(branchDetails, "postalCode", "pincode", "zipCode", "zip");
    const state        = getProperty(branchDetails, "stateOrProvince", "state", "province");
    const phone        = getProperty(branchDetails, "phoneNumber", "phone", "contactNumber", "mobile");
    const email        = getProperty(branchDetails, "email", "emailAddress");

    // ── Sales Order header ──────────────────────────────────────────
    const contactName       = salesOrder.contactName || salesOrder.customerName || "N/A";
    const salesOrderNumber  = salesOrder.salesOrderNumber || "N/A";
    const salesOrderDate    = salesOrder.salesOrderDate
      ? new Date(salesOrder.salesOrderDate).toLocaleDateString()
      : "N/A";
    const deliveryDate      = salesOrder.deliveryDate
      ? new Date(salesOrder.deliveryDate).toLocaleDateString()
      : "N/A";

    // ── Dynamic field definitions ───────────────────────────────────
    const dynamicFieldsArray = salesOrder.fieldValues || [];
    const uniqueDynamicFields = [];
    const seenFieldIds = new Set();
    dynamicFieldsArray.forEach((f) => {
      if (!seenFieldIds.has(f.salesOrderFieldId)) {
        seenFieldIds.add(f.salesOrderFieldId);
        uniqueDynamicFields.push(f);
      }
    });

    // ── Totals ──────────────────────────────────────────────────────
    const subtotal       = Number(totals.subtotal       ?? salesOrder.subTotal ?? 0);
    const cgstTotal      = Number(totals.cgstTotal      ?? 0);
    const sgstTotal      = Number(totals.sgstTotal      ?? 0);
    const totalTax       = Number(totals.totalTax       ?? salesOrder.gst ?? 0);
    const discountAmount = Number(totals.discount       ?? 0);
    const roundOffAmount = Number(totals.roundOffAmount ?? 0);
    const grandTotal     = Number(totals.grandTotal     ?? salesOrder.total ?? 0);

    // ── Items ───────────────────────────────────────────────────────
    const itemsArray = salesOrder.details || salesOrder.items || salesOrder.salesOrderItems || [];
    const totalItemsCount = itemsArray.length;

    const itemsSubtotal = itemsArray.reduce((acc, item) => {
      const dq = item.displayQuantity != null
        ? parseFloat(item.displayQuantity)
        : parseFloat(item.quantity || 0);
      return acc + dq * (Number(item.amount) || 0);
    }, 0);

    // ── Dynamic header columns ──────────────────────────────────────
    const dynamicHeaderColumns = uniqueDynamicFields
      .map((field) => `<th>${field.fieldName || "Field"}</th>`)
      .join("");

    // ── Item rows ───────────────────────────────────────────────────
    const itemRows = itemsArray
      .map((item, index) => {
        const productName = item.productName || "-";
        const hsnCode     = item.hsnCode || item.hsn || "-";
        const description = item.description || "";
        const displayQty = item.displayQuantity != null
          ? parseFloat(item.displayQuantity)
          : parseFloat(item.quantity || 0);
        const unitName = item.unitName || item.unit || item.unitTypeName || "Units";
        const amount   = Number(item.amount) || 0;
        const cgst     = Number(item.cgst)   || 0;
        const sgst     = Number(item.sgst)   || 0;

        const baseAmount     = displayQty * amount;
        const itemRatio      = itemsSubtotal > 0 ? baseAmount / itemsSubtotal : 0;
        const discountedBase = applyDiscount ? baseAmount - discountAmount * itemRatio : baseAmount;
        const cgstAmount     = applyGST ? (discountedBase * cgst) / 100 : 0;
        const sgstAmount     = applyGST ? (discountedBase * sgst) / 100 : 0;
        const rowTotal       = discountedBase + cgstAmount + sgstAmount;

        const itemFieldValues = item.fieldValues || item.salesOrderFieldValues || [];
        const dynamicValueCells = uniqueDynamicFields
          .map((field) => {
            const match = itemFieldValues.find(
              (v) => String(v.salesOrderFieldId) === String(field.salesOrderFieldId)
            );
            const invoiceMatch = dynamicFieldsArray.find(
              (v) => String(v.salesOrderFieldId) === String(field.salesOrderFieldId)
            );
            return `<td>${match?.fieldValue || invoiceMatch?.fieldValue || "-"}</td>`;
          })
          .join("");

        const gstRate   = cgst + sgst;
const gstAmount = cgstAmount + sgstAmount;
const gstCells  = applyGST
  ? `<td>${gstRate}%<br><small></small></td>`
  : "";

        return `
          <tr>
            <td>${index + 1}</td>
            ${dynamicValueCells}
        <td style="text-align:left; padding-left:8px;">
         <span style="font-weight:700; font-size:15px;">
                ${productName} -  ${description ? `<span style="color:#555; font-size:12px;">${description}</span>` : ""}
          </span>
</td>
        <td>${hsnCode}</td>
            <td>${displayQty} ${unitName}</td>
            <td>₹${amount.toFixed(2)}</td>
            ${gstCells}
            <td>₹${rowTotal.toFixed(2)}</td>
          </tr>
        `;
      })
      .join("");

    const gstHeaderCols = applyGST ? `<th>GST / Tax</th>` : "";

    const fullAddress  = [addressLine1, addressLine2].filter(Boolean).join(" ");
    const cityStateZip = [city, postalCode ? `- ${postalCode}` : "", state ? `, ${state}` : ""]
      .filter(Boolean)
      .join(" ");

      const numberToWords = (num) => {
  const a = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine",
    "Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen",
    "Seventeen","Eighteen","Nineteen"];
  const b = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
  const inWords = (n) => {
    if (n === 0) return "";
    if (n < 20) return a[n] + " ";
    if (n < 100) return b[Math.floor(n/10)] + " " + a[n%10] + " ";
    if (n < 1000) return a[Math.floor(n/100)] + " Hundred " + inWords(n%100);
    if (n < 100000) return inWords(Math.floor(n/1000)) + "Thousand " + inWords(n%1000);
    if (n < 10000000) return inWords(Math.floor(n/100000)) + "Lakh " + inWords(n%100000);
    return inWords(Math.floor(n/10000000)) + "Crore " + inWords(n%10000000);
  };
  const [intPart, decPart] = num.toFixed(2).split(".");
  const words = inWords(parseInt(intPart)).trim();
  const paise = parseInt(decPart);
  return `${words} Rupees${paise > 0 ? " and " + inWords(paise).trim() + " Paise" : ""} Only`;
};

const grandTotalInWords = numberToWords(grandTotal);

    // ── HTML ────────────────────────────────────────────────────────
    const htmlContent = `
    <html>
      <head>
        <title>Sales Order</title>
        <style>
          @media print { @page { margin: 0.5cm; } body { margin: 0.5cm; } }
          body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; min-height: 90vh; position: relative; }
          table { border-collapse: collapse; width: 100%; margin-top: 10px; }
          th, td { border: 1px solid #000; padding: 6px; text-align: center; }
          th { background-color: #f0f0f0; font-weight: bold; }
          .left-align td { text-align: left !important; }
          .totals { margin-top: 20px; text-align: right; line-height: 1.8; }
          .totals .small { font-size: 12px; }
          .totals .total { font-size: 20px; font-weight: bold; margin-top: 10px; }
          .bottom-section { display: flex; justify-content: space-between; align-items: flex-start; margin-top: 40px; }
          .bottom-section { display: flex; justify-content: space-between; align-items: flex-start; margin-top: 40px; }
         .terms { font-size: 10px; margin-top: 40px; }
        .sign { font-weight: bold; text-align: right; margin-top: 20px; }
        </style>
      </head>
      <body>
        ${generatePrintableHeader()}

        <h3 style="text-align:center; margin:10px 0;">SALES ORDER</h3>

        <table class="left-align">
          <tr>
            <td style="width:50%;"><strong>Sales Order No:</strong> ${salesOrderNumber}</td>
            <td style="width:50%;"><strong>Order Date:</strong> ${salesOrderDate}</td>
          </tr>
         
        </table>

        <table style="margin-top:20px;">
          <tr class="left-align">
            <td style="width:50%; padding:8px;">
              <strong>Order From:</strong><hr>
              ${companyName || "Company Name"}<br>
              ${fullAddress ? `${fullAddress}<br>` : ""}
              ${cityStateZip ? `${cityStateZip}<br>` : ""}
              Ph: ${phone || "-"}<br>
              Email: ${email || "-"}
            </td>
            <td style="width:50%; padding:12px;">
              <strong>Order To:</strong><hr>
              ${contactName}<br>
              ${salesOrder.phoneNumber ? `Ph: ${salesOrder.phoneNumber}<br>` : ""}
              ${salesOrder.billingAddress || ""}<br>
              ${salesOrder.city || ""}<br>
              ${salesOrder.state || ""} ${salesOrder.pincode || ""}
            </td>
          </tr>
        </table>

        <h4 style="text-align:center; margin-top:20px;">Item Details</h4>
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              ${dynamicHeaderColumns}
             <th>Item-Description</th>
              <th>HSN/SKU</th>
              <th>Qty / Unit</th>
              <th>Unit Price</th>
              ${gstHeaderCols}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>

        <div style="margin-top:10px; font-size:12px;">
          <strong>Total Items:</strong> ${totalItemsCount}
        </div>
        <div style="margin-top:6px; font-size:12px;">
        <strong>Amount in Words:</strong> ${grandTotalInWords}
      </div>

        <div class="totals">
          <div class="small"><strong>Sub Total:</strong> ₹${subtotal.toFixed(2)}</div>
          ${applyDiscount ? `<div class="small"><strong>Discount${discountType === "percentage" ? ` (${discount}%)` : ""}:</strong> - ₹${discountAmount.toFixed(2)}</div>` : ""}
          ${applyGST ? `<div class="small"><strong>CGST:</strong> ₹${cgstTotal.toFixed(2)}</div><div class="small"><strong>SGST:</strong> ₹${sgstTotal.toFixed(2)}</div><div class="small"><strong>Total Tax:</strong> ₹${totalTax.toFixed(2)}</div>` : ""}
          ${applyRoundOff ? `<div class="small"><strong>Round Off:</strong> ${roundOffAmount >= 0 ? "+" : ""}₹${roundOffAmount.toFixed(2)}</div>` : ""}
          <div class="total"><strong>Total Amount:</strong> ₹${grandTotal.toFixed(2)}</div>
        </div>

          <div class="terms">
            <strong>Terms & Conditions:</strong>
            <ul>
              ${termsLines}
            </ul>
          </div>

          <div class="sign">
            Authorized Signatory<br>
            ${companyName || "Company Name"}
          </div>

        <script>
          window.onload = function () {
            setTimeout(() => { window.print(); window.close(); }, 500);
          };
        </script>
      </body>
    </html>`;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(htmlContent);
    iframe.contentDocument.close();

  } catch (err) {
    console.error("Sales order print failed:", err);
    alert("Failed to generate sales order");
  }
};