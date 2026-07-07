import { getHospitalAddress } from "./hospitalAddress";
import { generatePrintableHeader } from "./generatePrintableHeader";
import instance from "../Axios";

// ── Helper: show / hide a full-screen PDF spinner ───────────────
const SPINNER_ID = "pdf-download-spinner";

function showPdfSpinner() {
  if (document.getElementById(SPINNER_ID)) return;
  const overlay = document.createElement("div");
  overlay.id = SPINNER_ID;
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: rgba(0, 0, 0, 0.45);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    backdrop-filter: blur(2px);
  `;
  overlay.innerHTML = `
    <div style="
      width: 52px; height: 52px;
      border: 5px solid rgba(255,255,255,0.25);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: pdfSpin 0.75s linear infinite;
    "></div>
    <span style="color:#fff; font-size:14px; font-family:Arial,sans-serif; font-weight:600; letter-spacing:0.5px;">
      Generating PDF…
    </span>
    <style>
      @keyframes pdfSpin {
        to { transform: rotate(360deg); }
      }
    </style>
  `;
  document.body.appendChild(overlay);
}

function hidePdfSpinner() {
  const el = document.getElementById(SPINNER_ID);
  if (el) el.remove();
}

export const printPaymentInvoice = async ({ invoice, mode = "print" }) => {
  try {
    await getHospitalAddress();

    const industryDetails = JSON.parse(
      localStorage.getItem("branchDetails") || "{}"
    );
    const industryId = industryDetails?.industryId || industryDetails?.id || 1;

    // ── Invoice header ──────────────────────────────────────────────
    const customerName  = invoice.customerName  || "N/A";
    const invoiceNumber = invoice.invoiceNumber || "N/A";
    const invoiceDate   = invoice.invoiceDate
      ? new Date(invoice.invoiceDate).toLocaleDateString()
      : "N/A";
    const validTill = invoice.validTill
      ? new Date(invoice.validTill).toLocaleDateString()
      : "N/A";

    // ── Payment details (declared FIRST) ────────────────────────────
    const payments   = invoice.paymentDetails || [];
    const totalPaid  = payments.reduce((s, p) => s + parseFloat(p.paidAmount || 0), 0);
    const total      = Number(invoice.total ?? 0);
    const balanceDue = Math.max(total - totalPaid, 0);

    // ── Derive payment status from actual numbers ───────────────────
    const derivedPaymentStatus =
      total > 0 && totalPaid >= total ? "Paid"    :
      totalPaid > 0                   ? "Partial" :
                                        "Unpaid";

    const statusName = derivedPaymentStatus;

    // ── Fetch Terms & Conditions ────────────────────────────────────
    let termsAndConditions = [];
    let termsTypes = [];

    try {
      const [termsRes, termsTypesRes] = await Promise.all([
        instance.get(`/TermsAndCondition/industry/${industryId}`),
        instance.get(`/Termstype/industry/${industryId}`)
      ]);
      if (termsRes?.data)      termsAndConditions = termsRes.data;
      if (termsTypesRes?.data) termsTypes         = termsTypesRes.data;
    } catch (termsErr) {
      console.warn("Could not fetch terms:", termsErr);
    }

    const invoiceTermsType = termsTypes.find(
      (t) => t.termstypeName?.trim().toLowerCase() === "record payment" && t.isActive
    );
    const invoiceTerms = invoiceTermsType
      ? termsAndConditions.find(
          (t) => Number(t.termsTypeId) === Number(invoiceTermsType.termstypeId) && t.isActive
        )
      : null;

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

    // ── Payment rows ────────────────────────────────────────────────
    const paymentRows = payments.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${new Date(p.createdAt).toLocaleDateString()}</td>
        <td>${p.paymentMode || "-"}</td>
        <td>${p.referenceNumber || "-"}</td>
        <td>₹${parseFloat(p.paidAmount || 0).toFixed(2)}</td>
        <td>${p.notes || "-"}</td>
        <td>${p.statusName || "-"}</td>
      </tr>`).join("");

    // ── Ribbon color ────────────────────────────────────────────────
    const s = statusName?.toLowerCase() || "";
    const ribbonPrintColor =
      s === "paid"                          ? "#28a745" :
      s.includes("partial")                 ? "#ffa500" :
      s === "unpaid"                        ? "#dc3545" :
      s === "cancelled" || s === "rejected" ? "#ff4d4f" :
      s === "draft"                         ? "#faad14" :
      "#1677ff";

    // ── Shared HTML body ────────────────────────────────────────────
    const bodyHTML = `
      <div class="ribbon-wrapper">
        <div class="ribbon">${statusName.toUpperCase()}</div>
      </div>

      ${generatePrintableHeader()}

      <h3 style="text-align:center; margin:10px 0;">PAYMENT DETAILS</h3>

      <table class="left-align">
        <tr>
          <td style="width:50%;"><strong>Invoice No:</strong> ${invoiceNumber}</td>
          <td style="width:50%;"><strong>Invoice Date:</strong> ${invoiceDate}</td>
        </tr>
        <tr>
          <td><strong>Due Date:</strong> ${validTill}</td>
          <td><strong>Customer:</strong> ${customerName}</td>
        </tr>
      </table>

      <table style="margin-top:20px; width:100%; border-collapse:collapse;">
        <tr class="left-align">
          <td style="width:50%; padding:10px; vertical-align:top;">
            <strong>Invoice From:</strong><hr>
            ${industryDetails?.industryName || ""}<br>
            ${industryDetails?.addressLine1 || ""}<br>
            ${industryDetails?.city || ""}${industryDetails?.postalCode ? " - " + industryDetails.postalCode : ""}<br>
            Ph: ${industryDetails?.phoneNumber || "-"}
          </td>
          <td style="width:50%; padding:10px; vertical-align:top;">
            <strong>Invoice To:</strong><hr>
            ${customerName}<br>
            ${invoice.billingAddress || ""}<br>
            ${invoice.cityName || ""}${invoice.pincode ? " - " + invoice.pincode : ""}<br>
            ${invoice.stateName || ""}
            ${invoice.phoneNumber ? `Ph: ${invoice.phoneNumber}<br>` : ""}
          </td>
        </tr>
      </table>

      <h4 style="margin-top:24px; margin-bottom:6px;">Payment History</h4>
      <table>
        <thead>
          <tr>
            <th>S.No</th><th>Date</th><th>Mode</th>
            <th>Reference</th><th>Amount</th><th>Notes</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${paymentRows || `<tr><td colspan="7">No payments recorded</td></tr>`}
        </tbody>
      </table>

      <div class="totals">
        <div class="small"><strong>Invoice Total:</strong> ₹${total.toFixed(2)}</div>
        <div class="small"><strong>Total Paid:</strong> ₹${totalPaid.toFixed(2)}</div>
        <div class="grand"><strong>Balance Due:</strong> ₹${balanceDue.toFixed(2)}</div>
      </div>

      <div class="terms">
        <strong>Terms & Conditions:</strong>
        <ul>${termsLines}</ul>
      </div>

      <div class="sign">
        Authorized Signatory<br>
        ${industryDetails?.industryName || industryDetails?.branchName || ""}
      </div>
    `;

    const commonStyles = `
      @media print { @page { margin: 0.5cm; } body { margin: 0.5cm; } }
      body { font-family: Arial, sans-serif; font-size: 12px; padding: 20px; min-height: 90vh; position: relative; background: #fff; }
      table { border-collapse: collapse; width: 100%; margin-top: 10px; }
      th, td { border: 1px solid #000; padding: 6px; text-align: center; }
      th { background-color: #f0f0f0; font-weight: bold; }
      .left-align td { text-align: left !important; }
      .totals { margin-top: 16px; text-align: right; line-height: 2; }
      .totals .small { font-size: 12px; }
      .totals .grand { font-size: 14px; font-weight: bold; margin-top: 4px; }
      .sign { margin-top: 40px; font-weight: bold; text-align: right; }
      .terms { margin-top: 24px; font-size: 11px; }
      .terms ul { margin: 6px 0 0 0; padding-left: 18px; line-height: 1.8; }
      .ribbon-wrapper { position: absolute; top: 0; right: 0; width: 110px; height: 110px; overflow: hidden; pointer-events: none; }
      .ribbon {
        position: absolute; top: 22px; right: -30px; width: 140px; padding: 6px 0;
        background-color: ${ribbonPrintColor}; color: #fff; font-size: 11px; font-weight: bold;
        text-align: center; letter-spacing: 1px; transform: rotate(45deg); transform-origin: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.25);
        -webkit-print-color-adjust: exact; print-color-adjust: exact;
      }
    `;

    // ════════════════════════════════════════════════════════════════
    // PRINT MODE — opens new window and triggers window.print()
    // ════════════════════════════════════════════════════════════════
    if (mode === "print") {
      const printWindow = window.open("", "_blank");
      printWindow.document.write(`
        <html>
          <head>
            <title>Payment Details - ${invoiceNumber}</title>
            <style>${commonStyles}</style>
          </head>
          <body>
            ${bodyHTML}
            <script>
              window.onload = function () {
                setTimeout(() => { window.print(); window.close(); }, 500);
              };
            <\/script>
          </body>
        </html>
      `);
      printWindow.document.close();
      return;
    }

    // ════════════════════════════════════════════════════════════════
    // PDF MODE — renders in hidden iframe, captures with html2canvas,
    //            downloads via jsPDF — NO print dialog at all
    // ════════════════════════════════════════════════════════════════
    if (mode === "pdf") {
      showPdfSpinner();                                         // ← show spinner
      try {
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");

        // 1. Use a hidden IFRAME — fully isolated from app DOM
        const iframe = document.createElement("iframe");
        iframe.style.cssText = `
          position: fixed;
          left: -9999px;
          top: -9999px;
          width: 794px;
          height: 1123px;
          border: none;
          visibility: hidden;
        `;
        document.body.appendChild(iframe);

        // 2. Write HTML into iframe
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(`
          <html>
            <head><style>${commonStyles}</style></head>
            <body style="margin:0; padding:20px; background:#fff; width:794px; box-sizing:border-box;">
              ${bodyHTML}
            </body>
          </html>
        `);
        iframeDoc.close();

        // 3. Wait for render
        await new Promise(resolve => setTimeout(resolve, 700));

        // 4. Capture iframe body
        const canvas = await window.html2canvas(iframeDoc.body, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          width: 794,
          windowWidth: 794,
        });

        // 5. Remove iframe AFTER capture
        document.body.removeChild(iframe);

        // 6. Build PDF
        const { jsPDF } = window.jspdf;
        const pdf       = new jsPDF({ unit: "px", format: "a4", orientation: "portrait" });

        const pdfWidth  = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgWidth  = canvas.width;
        const imgHeight = canvas.height;
        const ratio     = pdfWidth / imgWidth;
        const scaledH   = imgHeight * ratio;
        const imgData   = canvas.toDataURL("image/jpeg", 0.95);

        if (scaledH <= pdfHeight) {
          pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, scaledH);
        } else {
          let yOffset   = 0;
          let remaining = scaledH;
          while (remaining > 0) {
            pdf.addImage(imgData, "JPEG", 0, -yOffset, pdfWidth, scaledH);
            remaining -= pdfHeight;
            yOffset   += pdfHeight;
            if (remaining > 0) pdf.addPage();
          }
        }

        pdf.save(`Payment_${invoiceNumber}.pdf`);
      } finally {
        hidePdfSpinner();                                       // ← always hide, even on error
      }
    }

  } catch (err) {
    console.error("Payment print failed:", err);
    hidePdfSpinner();
    alert("Failed to generate payment details");
  }
};

// ── Helper: dynamically load a script only once ─────────────────
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
    const script   = document.createElement("script");
    script.src     = src;
    script.onload  = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}