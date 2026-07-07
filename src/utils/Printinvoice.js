import { getHospitalAddress } from "./hospitalAddress";
import instance, { BASE_URL } from "../Axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { generatePrintableHeader } from "./generatePrintableHeader";



export const printInvoice = async ({
  invoice,
  applyGST = false,
  applyDiscount = false,
  applyRoundOff = false,
  discount = 0,
  discountType = "amount",
  totals = {},
  mode = "print", // "print" | "pdf"
}) => {
  try {
    await getHospitalAddress();

    const industryDetails = JSON.parse(
      localStorage.getItem("branchDetails")
    );

    const industryId = industryDetails?.industryId || industryDetails?.id;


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
  (t) => t.termstypeName?.trim().toLowerCase() === "invoice" && t.isActive
);

const invoiceTerms = invoiceTermsType
  ? termsAndConditions.find(
      (t) =>
        Number(t.termsTypeId) === Number(invoiceTermsType.termstypeId) &&
        t.isActive
    )
  : null;

    const logoPath = localStorage.getItem("industryLogo") || "";
    const logoUrl  = logoPath ? `${BASE_URL}${logoPath}` : "";

    // ── Invoice header ──────────────────────────────────────────────
    const contactName   = invoice.contactName || invoice.customerName || "N/A";
    const invoiceNumber = invoice.invoiceNumber || "N/A";
    const invoiceDate   = invoice.invoiceDate
      ? new Date(invoice.invoiceDate).toLocaleDateString()
      : "N/A";
    const validTill = invoice.validTill
      ? new Date(invoice.validTill).toLocaleDateString()
      : "N/A";
    const contact        = invoice.contact || {};
    const billingAddress = contact.billingAddress || invoice.billingAddress || "";

    // ── Ribbon: pick latest payment statusName, fallback to invoice statusName ──
    const paymentDetails = invoice.paymentDetails || [];
    const latestPayment  = paymentDetails.length > 0
      ? paymentDetails[paymentDetails.length - 1]
      : null;
    const ribbonStatus   = latestPayment?.statusName || invoice.statusName || "Draft";

    // ── Dynamic field definitions ───────────────────────────────────
    const dynamicFieldsArray  = invoice.invoiceFieldValues || [];
    const uniqueDynamicFields = [];
    const seenFieldIds        = new Set();
    dynamicFieldsArray.forEach((f) => {
      if (!seenFieldIds.has(f.invoiceFieldId)) {
        seenFieldIds.add(f.invoiceFieldId);
        uniqueDynamicFields.push(f);
      }
    });

    // ── Totals (passed in from InvoiceHistory - always correct) ─────
    const subtotal       = Number(totals.subtotal       ?? invoice.subTotal ?? 0);
    const cgstTotal      = Number(totals.cgstTotal      ?? 0);
    const sgstTotal      = Number(totals.sgstTotal      ?? 0);
    const totalTax       = Number(totals.totalTax       ?? invoice.gst ?? 0);
    const discountAmount = Number(totals.discount       ?? 0);
    const roundOffAmount = Number(totals.roundOffAmount ?? 0);
    const grandTotal     = Number(totals.grandTotal     ?? invoice.total ?? 0);

    // ── Items ───────────────────────────────────────────────────────
    const itemsArray      = invoice.items || invoice.invoiceItems || [];
    const totalItemsCount = itemsArray.length;

    const ratioBase = itemsArray.reduce((acc, item) => {
      return acc + parseFloat(item.quantity || 0) * (Number(item.amount) || 0);
    }, 0);

    // ── Shared per-item calculation ─────────────────────────────────
    const calcRow = (item) => {
      const displayQty = parseFloat(item.quantity || 0);
      console.log(displayQty);
      const amount     = Number(item.amount) || 0;
      const cgst       = Number(item.cgst)   || 0;
      const sgst       = Number(item.sgst)   || 0;

      const baseAmount     = displayQty * amount;
      const itemRatio      = ratioBase > 0 ? baseAmount / ratioBase : 0;
      const discountedBase = applyDiscount ? baseAmount - discountAmount * itemRatio : baseAmount;
      const cgstAmount     = applyGST ? (discountedBase * cgst) / 100 : 0;
      const sgstAmount     = applyGST ? (discountedBase * sgst) / 100 : 0;
      const rowTotal       = discountedBase + cgstAmount + sgstAmount;

      return { displayQty, amount, cgst, sgst, rowTotal };
    };

    // ── Ribbon color helpers ────────────────────────────────────────
    const getRibbonRGB = (status) => {
      const map = {
        Draft:     [250, 173, 20],
        Approved:  [82,  196, 26],
        Paid:      [82,  196, 26],
        Cancelled: [255, 77,  79],
        Unpaid:    [220, 53,  69],
        Rejected:  [255, 77,  79],
        Partial:   [255, 165,  0],
       "Partial Paid": [255, 165,  0],  // ← add this
        Pending:   [22,  119, 255],
      };
      return map[status] || [22, 119, 255];
    };

    const getRibbonHex = (status) => {
      const map = {
        Draft:     "#faad14",
        Approved:  "#52c41a",
        Paid:      "#52c41a",
        Cancelled: "#ff4d4f",
        Unpaid:    "#dc3545",
        Rejected:  "#ff4d4f",
        Partial:   "#ffa500",
         "Partial Paid": "#ffa500",  // ← add this
        Pending:   "#1677ff",
      };
      return map[status] || "#1677ff";
    };

    // ══════════════════════════════════════════════════════════════
    // PDF MODE - jsPDF + autoTable
    // ══════════════════════════════════════════════════════════════
    if (mode === "pdf") {
      const doc       = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y           = 15;

      // ── Logo ──
      if (logoUrl) {
        try {
          const img = await loadImageAsBase64(logoUrl);
          doc.addImage(img, "PNG", 14, y, 25, 18);
        } catch (_) {}
      }

      // ── Company name & address ──
      const companyName =
        industryDetails?.industryName || industryDetails?.branchName || "Company Name";
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(companyName, logoUrl ? 44 : 14, y + 6);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      const addr = [
        `${industryDetails?.addressLine1 || ""} ${industryDetails?.addressLine2 || ""}`.trim(),
        `${industryDetails?.city || ""} - ${industryDetails?.postalCode || ""}, ${industryDetails?.stateOrProvince || ""}`,
        `Ph: ${industryDetails?.phoneNumber || "-"} | Email: ${industryDetails?.email || "-"}`,
      ].filter(Boolean);
      addr.forEach((line, i) => doc.text(line, logoUrl ? 44 : 14, y + 13 + i * 5));

      // ── "TAX INVOICE" heading ──
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(13, 92, 99);
      doc.text("TAX INVOICE", pageWidth - 50, y + 8, { align: "right" });

      // ── Status Ribbon (top-right corner) ──────────────────────────
      const ribbonRGB  = getRibbonRGB(ribbonStatus);
      const ribbonSize = 38;

      doc.setFillColor(...ribbonRGB);
      doc.setDrawColor(...ribbonRGB);
      doc.triangle(
        pageWidth - ribbonSize, 0,
        pageWidth,              0,
        pageWidth,              ribbonSize,
        "F"
      );

      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      const labelX = pageWidth - ribbonSize / 2 + 1;
      const labelY = ribbonSize / 2 - 1;
      doc.text(ribbonStatus.toUpperCase(), labelX, labelY, {
        angle: 45,
        align: "center",
      });

      doc.setTextColor(0);
      // ─────────────────────────────────────────────────────────────

      y += 30;
      doc.setTextColor(0);
      doc.setDrawColor(220);
      doc.line(14, y, pageWidth - 14, y);
      y += 6;

      // ── Invoice meta ──
      doc.setFontSize(9);
      doc.setFont("helvetica", "bold");
      doc.text("Invoice No:", 14, y);
      doc.setFont("helvetica", "normal");
      doc.text(invoiceNumber, 40, y);

      doc.setFont("helvetica", "bold");
      doc.text("Invoice Date:", pageWidth / 2, y);
      doc.setFont("helvetica", "normal");
      doc.text(invoiceDate, pageWidth / 2 + 26, y);

      y += 6;
      doc.setFont("helvetica", "bold");
      doc.text("Due Date:", 14, y);
      doc.setFont("helvetica", "normal");
      doc.text(validTill, 40, y);

      // ── Bill To ──
      y += 10;
      doc.setFillColor(245, 245, 245);
      doc.roundedRect(14, y, (pageWidth - 28) / 2 - 4, 24, 2, 2, "F");
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text("Bill To", 18, y + 7);
      doc.setTextColor(0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(contactName, 18, y + 13);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100);
      if (invoice.phoneNumber) doc.text(`Ph: ${invoice.phoneNumber}`, 18, y + 18);
      if (invoice.cityName)    doc.text(invoice.cityName, 18, y + 23);
      doc.setTextColor(0);

      y += 30;

      // ── Items table ──
      const dynamicHeaders = uniqueDynamicFields.map((f) => f.fieldName || "Field");
      const gstHeaders     = applyGST ? ["GST / Tax"] : [];
      const tableHead      = [["#", ...dynamicHeaders, "Item-Description", "Qty / Unit", "Unit Price", ...gstHeaders, "Total"]];

      const tableBody = itemsArray.map((item, index) => {
        const { displayQty, amount, cgst, sgst, rowTotal } = calcRow(item);
        const unitName = item.unitName || item.unit || item.unitTypeName || "Units";
        const hsnCode  = item.hsnCode || item.hsn || "-";

        const itemFieldValues = item.invoiceFieldValues || [];
        const dynamicValues   = uniqueDynamicFields.map((field) => {
          const match        = itemFieldValues.find((v) => String(v.invoiceFieldId) === String(field.invoiceFieldId));
          const invoiceMatch = dynamicFieldsArray.find((v) => String(v.invoiceFieldId) === String(field.invoiceFieldId));
          return match?.fieldValue || invoiceMatch?.fieldValue || "-";
        });

        const gstRate  = cgst + sgst;
        const gstCells = applyGST ? [`${gstRate}%`] : [];

        return [
          index + 1,
          ...dynamicValues,
          item.productName || "-",
          hsnCode,
          `${displayQty} ${unitName}`,
          `₹${amount.toFixed(2)}`,
          ...gstCells,
          `₹${rowTotal.toFixed(2)}`,
        ];
      });

      autoTable(doc, {
        startY:             y,
        head:               tableHead,
        body:               tableBody,
        theme:              "grid",
        headStyles:         { fillColor: [13, 92, 99], textColor: 255, fontStyle: "bold", fontSize: 9 },
        bodyStyles:         { fontSize: 9 },
        alternateRowStyles: { fillColor: [248, 252, 252] },
        margin:             { left: 14, right: 14 },
      });

      y = doc.lastAutoTable.finalY + 8;

      // ── Totals block ──
      const totalsData = [
        ["Sub Total", `₹${subtotal.toFixed(2)}`],
        ...(applyDiscount
          ? [[`Discount${discountType === "percentage" ? ` (${discount}%)` : ""}`, `- ₹${discountAmount.toFixed(2)}`]]
          : []),
        ...(applyGST
          ? [
              ["CGST",      `₹${cgstTotal.toFixed(2)}`],
              ["SGST",      `₹${sgstTotal.toFixed(2)}`],
              ["Total Tax", `₹${totalTax.toFixed(2)}`],
            ]
          : []),
        ...(applyRoundOff
          ? [[`Round Off`, `${roundOffAmount >= 0 ? "+" : ""}₹${roundOffAmount.toFixed(2)}`]]
          : []),
        ["Total Amount", `₹${grandTotal.toFixed(2)}`],
      ];

      autoTable(doc, {
        startY: y,
        body:   totalsData,
        theme:  "plain",
        styles: { fontSize: 9, halign: "right" },
        columnStyles: {
          0: { fontStyle: "bold", cellWidth: 120 },
          1: { cellWidth: 40 },
        },
        margin: { left: 14, right: 14 },
        didParseCell: (data) => {
          if (data.row.index === totalsData.length - 1) {
            data.cell.styles.fontStyle = "bold";
            data.cell.styles.fontSize  = 11;
            data.cell.styles.textColor = [13, 92, 99];
          }
        },
      });

      y = doc.lastAutoTable.finalY + 10;

      // ── Terms & footer ──
      const pdfTermsList = invoiceTerms?.termsContent
        ? invoiceTerms.termsContent
            .split("\n")
            .filter((line) => line.trim() !== "")
            .map((line) => `• ${line.replace(/^\d+\.\s*/, "").trim()}`)
        : [
            `• Payment due by ${validTill}`,
            "• Goods once sold will not be taken back",
            "• All disputes subject to jurisdiction only",
          ];

      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text("Terms & Conditions:", 14, y);
      pdfTermsList.forEach((line, i) => {
        doc.text(line, 14, y + 5 + i * 5);
      });

      doc.setFont("helvetica", "bold");
      doc.setTextColor(0);
      doc.text("Authorized Signatory", pageWidth - 14, y + 15, { align: "right" });
      doc.text(companyName, pageWidth - 14, y + 20, { align: "right" });

      doc.save(`Invoice_${invoiceNumber}.pdf`);
      return;
    }


    const totalPaidAmount = paymentDetails.reduce(
  (sum, p) => sum + Number(p.paidAmount || 0),
  0
);

const balanceAmount = Number(invoice.balanceAmount || 0);

const paymentRows = paymentDetails
  .map(
    (p, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${p.paymentMode || "-"}</td>
        <td>${p.referenceNumber || "-"}</td>
        <td>₹${Number(p.paidAmount || 0).toFixed(2)}</td>
      </tr>
    `
  )
  .join("");
    // ══════════════════════════════════════════════════════════════
    // PRINT MODE - iframe
    // ══════════════════════════════════════════════════════════════

    const dynamicHeaderColumns = uniqueDynamicFields
      .map((field) => `<th>${field.fieldName || "Field"}</th>`)
      .join("");

    const itemRows = itemsArray
      .map((item, index) => {
        const { displayQty, amount, cgst, sgst, rowTotal } = calcRow(item);
        const productName = item.productName || "";
        const hsnCode     = item.hsnCode || item.hsn || "-";
        const description = item.description || "";
        const unitName    = item.unitName || item.unit || item.unitTypeName || "Units";

        const itemFieldValues   = item.invoiceFieldValues || [];
        const itemDynamicValues = uniqueDynamicFields
          .map((field) => {
            const match        = itemFieldValues.find((v) => String(v.invoiceFieldId) === String(field.invoiceFieldId));
            const invoiceMatch = dynamicFieldsArray.find((v) => String(v.invoiceFieldId) === String(field.invoiceFieldId));
            return `<td>${match?.fieldValue || invoiceMatch?.fieldValue || "-"}</td>`;
          })
          .join("");

        const gstRate   = cgst + sgst;
        const gstAmount = (applyGST ? ((displayQty * amount) * gstRate) / 100 : 0);
        const gstCells  = applyGST
          ? `<td>₹${gstAmount.toFixed(2)}</small></td>`
          : "";

        return `
          <tr>
            <td>${index + 1}</td>
            ${itemDynamicValues}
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

    const ribbonPrintColor = getRibbonHex(ribbonStatus);

    const termsLines = invoiceTerms?.termsContent
  ? invoiceTerms.termsContent
      .split("\n")
      .filter(line => line.trim() !== "")
      .map(line => `<li>${line.replace(/^\d+\.\s*/, "").trim()}</li>`)
      .join("")
  : `
      <li>Payment due by ${validTill}</li>
      <li>Goods once sold will not be taken back</li>
      <li>All disputes subject to jurisdiction only</li>
    `;

    const htmlContent = `
    <html>
      <head>
        <title>Invoice</title>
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

          /* ── Ribbon ── */
          .ribbon-wrapper {
            position: absolute;
            top: 0;
            right: 0;
            width: 110px;
            height: 110px;
            overflow: hidden;
            pointer-events: none;
          }
          .ribbon {
            position: absolute;
            top: 22px;
            right: -30px;
            width: 140px;
            padding: 6px 0;
            background-color: ${ribbonPrintColor};
            color: #fff;
            font-size: 11px;
            font-weight: bold;
            text-align: center;
            letter-spacing: 1px;
            transform: rotate(45deg);
            transform-origin: center;
            box-shadow: 0 2px 6px rgba(0,0,0,0.25);
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        </style>
      </head>
      <body>

        <!-- Status Ribbon -->
        <div class="ribbon-wrapper">
          <div class="ribbon">${ribbonStatus.toUpperCase()}</div>
        </div>

        ${generatePrintableHeader()}
        <h3 style="text-align:center; margin:10px 0;">INVOICE</h3>

        <table class="left-align">
          <tr>
            <td><strong>Invoice No:</strong> ${invoiceNumber}</td>
            <td><strong>Invoice Date:</strong> ${invoiceDate}</td>
            <td><strong>Due Date:</strong> ${validTill}</td>
          </tr>
        </table>

        <table style="margin-top:20px; width:100%; border-collapse:collapse;">
          <tr class="left-align">
            <td style="width:50%; padding:10px; vertical-align:top;">
              <strong>Invoice From:</strong><hr>
              ${industryDetails?.industryName || ""}<br>
              ${industryDetails?.addressLine1 || ""}<br>
              ${industryDetails?.city || ""} - ${industryDetails?.postalCode || ""}<br>
              Ph: ${industryDetails?.phoneNumber || "-"}
            </td>
            <td style="width:50%; padding:10px; vertical-align:top;">
              <strong>Invoice To:</strong><hr>
              ${contactName}<br>
              ${invoice.billingAddress || ""}<br>
              ${invoice.cityName || ""}- ${invoice.pincode || ""}<br>
              ${invoice.state || ""}
              ${invoice.phoneNumber ? `Ph: ${invoice.phoneNumber}<br>` : ""}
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
           <div class="totals" style="margin-top:10px;">
  <div class="small"><strong>Paid Amount:</strong> ₹${totalPaidAmount.toFixed(2)}</div>
  <div class="small"><strong>Balance Amount:</strong> ₹${balanceAmount.toFixed(2)}</div>
</div>
          <div class="total"><strong>Total Amount:</strong> ₹${grandTotal.toFixed(2)}</div>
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
    console.error("Invoice print/pdf failed:", err);
    alert("Failed to generate invoice");
  }
};

// ── Helper: load image URL as base64 for jsPDF ──────────────────────────────
function loadImageAsBase64(url) {
  return new Promise((resolve, reject) => {
    const img       = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas  = document.createElement("canvas");
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src     = url;
  });
}