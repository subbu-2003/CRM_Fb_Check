import { getHospitalAddress } from "./hospitalAddress";
import { generatePrintableHeader } from "./generatePrintableHeader";
import { BASE_URL } from "../Axios";
import instance from "../Axios";

export const PrintPurchaseOrder = async ({
  purchase,
  applyGST = false,
  applyDiscount = false,
  applyRoundOff = false,
  discount = 0,
  discountType = "amount",
  totals = {},
  mode = "print", // reserved for future use
}) => {
  console.log(purchase);
  try {
    await getHospitalAddress();

    const industryDetails = JSON.parse(
      localStorage.getItem("branchDetails") || "{}"
    );

    const industryId = industryDetails?.industryId ; // ← add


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

const invoiceTermsType = termsTypes.find(
  (t) => t.termstypeName?.trim().toLowerCase() === "purchase" && t.isActive
);


const invoiceTerms = invoiceTermsType
  ? termsAndConditions.find(
      (t) =>
        Number(t.termsTypeId) === Number(invoiceTermsType.termstypeId) &&
        t.isActive
    )
  : null;

    const logoPath = localStorage.getItem("industryLogo") || "";
    const logoUrl = logoPath ? `${BASE_URL}${logoPath}` : "";

    // ── Purchase header ─────────────────────────────────────────────
    const vendorName =
      purchase.contact?.name ||
      purchase.contactName ||
      purchase.vendorName ||
      "N/A";

    const purchaseNumber = purchase.purchaseNumber || "N/A";

    const purchaseDate = purchase.purchaseDate
      ? new Date(purchase.purchaseDate).toLocaleDateString()
      : "N/A";

    const dueDate = purchase.dueDate
      ? new Date(purchase.dueDate).toLocaleDateString()
      : "N/A";

    // ── Dynamic field definitions ───────────────────────────────────
    const dynamicFieldsArray = purchase.purchaseFieldValues || [];
    const uniqueDynamicFields = [];
    const seenFieldIds = new Set();
    dynamicFieldsArray.forEach((f) => {
      if (!seenFieldIds.has(f.purchaseFieldId)) {
        seenFieldIds.add(f.purchaseFieldId);
        uniqueDynamicFields.push(f);
      }
    });

    const termsLines = invoiceTerms?.termsContent
  ? invoiceTerms.termsContent
      .split("\n")
      .filter(line => line.trim() !== "")
      .map(line => `<li>${line.replace(/^\d+\.\s*/, "").trim()}</li>`)
      .join("")
  : `
      <li>Delivery as per agreed schedule</li>
      <li>Goods once received will not be returned</li>
      <li>Subject to our jurisdiction</li>
    `;

    // ── Totals ──────────────────────────────────────────────────────
    const subtotal       = Number(totals.subtotal       ?? purchase.totalAmount ?? 0);
    const cgstTotal      = Number(totals.cgstTotal      ?? 0);
    const sgstTotal      = Number(totals.sgstTotal      ?? 0);
    const totalTax       = Number(totals.totalTax       ?? purchase.gstAmount   ?? 0);
    const discountAmount = Number(totals.discount       ?? 0);
    const roundOffAmount = Number(totals.roundOffAmount ?? 0);
    const grandTotal     = Number(totals.grandTotal     ?? purchase.totalAmount ?? 0);

    // ── Items ───────────────────────────────────────────────────────
    const itemsArray = purchase.purchaseDetails || purchase.items || [];
    const totalItemsCount = itemsArray.length;

    const itemsSubtotal = itemsArray.reduce((acc, item) => {
      const dq = item.displayQuantity != null
        ? parseFloat(item.displayQuantity)
        : parseFloat(item.quantity || 0);
      return acc + dq * (Number(item.purchasePrice || item.amount) || 0);
    }, 0);

    // ── Dynamic header columns ──────────────────────────────────────
    const dynamicHeaderColumns = uniqueDynamicFields
      .map((field) => `<th>${field.fieldName || "Field"}</th>`)
      .join("");

    // ── Item rows ───────────────────────────────────────────────────
    const itemRows = itemsArray
      .map((item, index) => {
        console.log(item)
        const productName = item.productName || item.names?.productName || "-";
      const hsnCode     = item.names?.hsnCode || item.hsnCode || item.hsn || "-";
      const description = item.names?.descriptions || item.description || "";
        const displayQty = item.displayQuantity != null
          ? parseFloat(item.displayQuantity)
          : parseFloat(item.quantity || 0);
        const unitName = item.unitName || item.names.unitName || item.unitTypeName || "Units";
        const price    = Number(item.purchasePrice || item.amount) || 0;
        const cgst     = Number(item.cgst) || 0;
        const sgst     = Number(item.sgst) || 0;

        const baseAmount     = displayQty * price;
        const itemRatio      = itemsSubtotal > 0 ? baseAmount / itemsSubtotal : 0;
        const discountedBase = applyDiscount ? baseAmount - discountAmount * itemRatio : baseAmount;
        const cgstAmount     = applyGST ? (discountedBase * cgst) / 100 : 0;
        const sgstAmount     = applyGST ? (discountedBase * sgst) / 100 : 0;
        const rowTotal       = discountedBase + cgstAmount + sgstAmount;

        const itemFieldValues = item.purchaseFieldValues || item.fieldValues || [];
        const dynamicValueCells = uniqueDynamicFields
          .map((field) => {
            const match = itemFieldValues.find(
              (v) => String(v.purchaseFieldId) === String(field.purchaseFieldId)
            );
            const invoiceMatch = dynamicFieldsArray.find(
              (v) => String(v.purchaseFieldId) === String(field.purchaseFieldId)
            );
            return `<td>${match?.fieldValue || invoiceMatch?.fieldValue || "-"}</td>`;
          })
          .join("");

        const gstRate   = cgst + sgst;
        const gstCells  = applyGST
          ? `<td>${gstRate}%<br></td>`
          : "";

        return `
          <tr>
            <td>${index + 1}</td>
           <td style="text-align:left; padding-left:8px;">
              <span style="font-weight:700; font-size:15px;">
                ${productName} -  ${description ? `<span style="color:#555; font-size:12px;">${description}</span>` : ""}
              </span>
             
            </td>
            <td>${hsnCode}</td>
            <td>${displayQty} ${unitName}</td>
            ${dynamicValueCells}
            <td>₹${price.toFixed(2)}</td>
            ${gstCells}
            <td>₹${rowTotal.toFixed(2)}</td>
          </tr>
        `;
      })
      .join("");

    const gstHeaderCols = applyGST ? `<th>GST / Tax</th>` : "";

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
        <title>Purchase Order</title>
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
          .terms { font-size: 10px; position: absolute; bottom: 40px; left: 20px; width: calc(100% - 40px); }
          .sign { position: absolute; bottom: 40px; right: 20px; font-weight: bold; text-align: right; }
        </style>
      </head>
      <body>
        ${generatePrintableHeader()}

        <h3 style="text-align:center; margin:10px 0;">PURCHASE ORDER</h3>

        <table class="left-align">
          <tr>
            <td style="width:50%;"><strong>PO No:</strong> ${purchaseNumber}</td>
            <td style="width:50%;"><strong>PO Date:</strong> ${purchaseDate}</td>
          </tr>
          <tr>
            <td><strong>Due Date:</strong> ${dueDate}</td>
            <td><strong>Supplier:</strong> ${vendorName}</td>
          </tr>
        </table>

        <table style="margin-top:20px;">
          <tr class="left-align">
            <td style="width:50%; padding:8px;">
              <strong>Purchase From:</strong><hr>
              ${industryDetails?.industryName || industryDetails?.branchName || ""}<br>
              ${industryDetails?.addressLine1 || industryDetails?.address || ""}<br>
              ${industryDetails?.city || ""} - ${industryDetails?.postalCode || industryDetails?.pincode || ""}<br>
              Ph: ${industryDetails?.phoneNumber || industryDetails?.phone || "-"}
            </td>
            <td style="width:50%; padding:8px;">
              <strong>Purchase To:</strong><hr>
              ${vendorName}<br>
              ${purchase.contact?.phoneNumber ? `Ph: ${purchase.contact.phoneNumber}<br>` : ""}
              ${purchase.billingAddress || ""}<br>
              ${purchase.city || ""}<br>
              ${purchase.state || ""} ${purchase.pincode || ""}
            </td>
          </tr>
        </table>

        <h4 style="text-align:center; margin-top:20px;">Item Details</h4>
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              <th>Item-Description</th>
               <th>HSN/SKU</th>
              <th>Qty / Unit</th>
              ${dynamicHeaderColumns}
              <th>Per Unit Price</th>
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
          <div class="total"><strong>Grand Total:</strong> ₹${grandTotal.toFixed(2)}</div>
        </div>

        <div class="sign">
          Authorized Signatory<br>
          ${industryDetails?.industryName || industryDetails?.branchName || ""}
        </div>

       <div class="terms">
          <strong>Terms & Conditions:</strong>
          <ul>
            ${termsLines}
          </ul>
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
    console.error("Purchase print failed:", err);
    alert("Failed to print purchase order");
  }
};