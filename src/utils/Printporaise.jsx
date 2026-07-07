import { BASE_URL } from "../Axios";
import { getHospitalAddress } from "./hospitalAddress";
import { generatePrintableHeader } from "./generatePrintableHeader";
import instance from "../Axios";

/**
 * PrintPoRaise
 * Prints all selected Purchase Raise records in a single page -
 * one combined table with all items, grouped by supplier.
 *
 * @param {Array} selectedItems - array of purchaseRaise records to print
 */
export const PrintPoRaise = async (selectedItems = []) => {
  if (!selectedItems.length) return;

  try {
    await getHospitalAddress();

    const industryDetails = JSON.parse(
      localStorage.getItem("branchDetails") || "{}"
    );
    const industryId = industryDetails?.industryId || industryDetails?.id || 1;

    const logoPath = localStorage.getItem("industryLogo") || "";
    const logoUrl  = logoPath ? `${BASE_URL}${logoPath}` : "";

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
  (t) => t.termstypeName?.toLowerCase() === "purchase raise" && t.isActive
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
      .map(line => `<div>• ${line.replace(/^\d+\.\s*/, "").trim()}</div>`)
      .join("")
  : `
      <div>• Delivery as per agreed schedule</div>
      <div>• Goods once ordered cannot be cancelled</div>
      <div>• Subject to jurisdiction</div>
    `;

    // ── Flatten all items from all selected PO raises into one list ──
    let globalIndex = 1;
    let allItemRows = "";
    let grandTotalQty = 0;

    selectedItems.forEach((po) => {
      const contactName = po.contactName || po.contact?.name || "N/A";
      const status      = po.status || "Pending";
      const createdAt   = po.createdAt
        ? new Date(po.createdAt).toLocaleDateString("en-IN")
        : "N/A";
      const poId        = po.purchaseRaiseId || po.poId || "-";
      const details     = Array.isArray(po.details) ? po.details : [];
      const poQty       = details.reduce((s, d) => s + Number(d.quantity || 0), 0);
      grandTotalQty    += poQty;

      const statusColor =
        status === "Completed" ? "#16a34a"
        : status === "Cancelled" ? "#dc2626"
        : "#d97706";

      // ── Supplier header row spanning all columns ──
      allItemRows += `
        <tr>
          <td colspan="5" style="
            background: #0b1d3a;
            color: #000;
            font-weight: 700;
            font-size: 12px;
            padding: 6px 10px;
            text-align: left;
          ">
            Supplier: ${contactName}
            &nbsp;&nbsp;|&nbsp;&nbsp;
            Date: ${createdAt}
            &nbsp;&nbsp;|&nbsp;&nbsp;
            Status: <span style="color:#fbbf24;">${status}</span>
          </td>
        </tr>
      `;

      // ── Item rows for this PO ──
      if (details.length === 0) {
        allItemRows += `
          <tr>
            <td colspan="5" style="color:#bbb; font-style:italic;">No items</td>
          </tr>
        `;
      } else {
        details.forEach((d) => {
          const productName = d.productName || `Product ${d.productId}`;
          const quantity    = Number(d.quantity || 0);
          allItemRows += `
            <tr>
              <td style="text-align:center;">${globalIndex++}</td>
              <td style="text-align:left; padding-left:10px;">${productName}</td>
              <td style="text-align:center;">${contactName}</td>
              <td style="text-align:center;">${quantity}</td>
              <td style="text-align:center; color:${statusColor}; font-weight:600;">${status}</td>
            </tr>
          `;
        });

        // ── Sub-total row per supplier ──
        allItemRows += `
          <tr style="background:#f0f4ff;">
            <td colspan="3" style="text-align:right; padding-right:10px; font-weight:600; font-size:11px; color:#555;">
              Sub-total for ${contactName}
            </td>
            <td style="text-align:center; font-weight:700;">${poQty}</td>
            <td></td>
          </tr>
        `;
      }
    });

    // ── Grand total row ──────────────────────────────────────────
    allItemRows += `
      <tr style="background:#0b1d3a; color:#fff;">
        <td colspan="3" style="text-align:right; padding-right:10px; font-weight:700; font-size:13px;">
          Grand Total Quantity
        </td>
        <td style="text-align:center; font-weight:700; font-size:14px;">${grandTotalQty}</td>
        <td></td>
      </tr>
    `;

    // ── Print date & summary ──────────────────────────────────────
    const printDate   = new Date().toLocaleString("en-IN");
    const totalOrders = selectedItems.length;
    const totalItems  = selectedItems.reduce((s, po) => s + (po.details?.length || 0), 0);

    // ── Full HTML ────────────────────────────────────────────────
    const htmlContent = `
      <html>
        <head>
          <title>Purchase Raise Order</title>
          <style>
            @media print {
              @page { margin: 0.6cm; size: A4; }
              body  { margin: 0; }
            }
            body {
              font-family: Arial, sans-serif;
              font-size: 12px;
              padding: 16px;
              color: #111;
            }
            h3 {
              text-align: center;
              margin: 10px 0 4px;
              font-size: 16px;
              letter-spacing: 1px;
              text-transform: uppercase;
            }
            .summary-bar {
              display: flex;
              justify-content: space-between;
              background: #f5f7fa;
              border: 1px solid #ddd;
              border-radius: 4px;
              padding: 8px 14px;
              margin: 10px 0 14px;
              font-size: 12px;
            }
            .summary-bar span { font-weight: 700; color: #0b1d3a; }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            th {
              background: #0b1d3a;
              color: #fff;
              padding: 8px;
              font-size: 12px;
              font-weight: 700;
              text-align: center;
            }
            td {
              border: 1px solid #ccc;
              padding: 6px 8px;
              font-size: 12px;
            }
            tr:hover td { background: #f9fafb; }
            .footer {
              margin-top: 30px;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }
            .terms {
              font-size: 10px;
              color: #555;
              max-width: 55%;
            }
            .sign {
              text-align: center;
              font-size: 12px;
            }
            .sign-line {
              border-top: 1px solid #000;
              width: 170px;
              padding-top: 4px;
              margin-top: 36px;
            }
          </style>
        </head>
        <body>

          ${generatePrintableHeader()}

          <h3>Purchase Raise Order</h3>
          <hr style="border:none; border-top:2px solid #0b1d3a; margin:0 0 10px;" />

          <!-- Summary bar -->
          <div class="summary-bar">
            <div>Total Orders: <span>${totalOrders}</span></div>
            <div>Total Items: <span>${totalItems}</span></div>
            <div>Total Quantity: <span>${grandTotalQty}</span></div>
            <div>Print Date: <span>${printDate}</span></div>
          </div>

          <!-- Combined items table -->
          <table>
            <thead>
              <tr>
                <th style="width:55px;">S.No</th>
                <th style="text-align:left; padding-left:10px;">Product Name</th>
                <th style="width:160px;">Supplier</th>
                <th style="width:90px;">Quantity</th>
                <th style="width:100px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${allItemRows}
            </tbody>
          </table>

          <!-- Footer -->
          <div class="footer">
            <div class="terms">
              <strong>Terms &amp; Conditions:</strong><br/>
              ${termsLines}
            </div>
            <div class="sign">
              <div class="sign-line">
                Authorized Signatory<br/>
                <strong>${industryDetails?.industryName || industryDetails?.branchName || ""}</strong>
              </div>
            </div>
          </div>

          <script>
            window.onload = function () {
              setTimeout(() => { window.print(); window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(htmlContent);
    iframe.contentDocument.close();

  } catch (err) {
    console.error("PO Raise print failed:", err);
    alert("Failed to print Purchase Raise order");
  }
};