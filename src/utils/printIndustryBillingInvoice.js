import axios from "../Axios";
import { message } from "antd";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import logoE2O from '/images/e2ologo.webp'

dayjs.extend(utc);
dayjs.extend(timezone);

const SPINNER_ID = "pdf-download-spinner";

function showSpinner(text = "Please wait…") {
    const existing = document.getElementById(SPINNER_ID);
    if (existing) { existing.querySelector("span").textContent = text; return; }
    const overlay = document.createElement("div");
    overlay.id = SPINNER_ID;
    overlay.style.cssText = `
        position:fixed; inset:0; z-index:99999;
        background:rgba(0,0,0,0.45);
        display:flex; flex-direction:column;
        align-items:center; justify-content:center; gap:16px;
        backdrop-filter:blur(2px);
    `;
    overlay.innerHTML = `
        <div style="width:52px;height:52px;border:5px solid rgba(255,255,255,0.25);
            border-top-color:#fff;border-radius:50%;
            animation:pdfSpin 0.75s linear infinite;"></div>
        <span style="color:#fff;font-size:14px;font-family:Arial,sans-serif;
            font-weight:600;letter-spacing:0.5px;">${text}</span>
        <style>@keyframes pdfSpin{to{transform:rotate(360deg);}}</style>
    `;
    document.body.appendChild(overlay);
}

function hideSpinner() {
    const el = document.getElementById(SPINNER_ID);
    if (el) el.remove();
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        if (document.querySelector(`script[src="${src}"]`)) { resolve(); return; }
        const s = document.createElement("script");
        s.src = src; s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
    });
}

async function getBase64Image(imgSrc) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            canvas.getContext("2d").drawImage(img, 0, 0);
            resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = () => resolve("");
        img.src = imgSrc;
    });
}

export const printIndustryBillingInvoice = async ({ billing, industryId, mode = "pdf" }) => {
    if (!billing) { message.error("Billing data is missing"); return; }
    if (!industryId) { message.error("Industry ID is missing"); return; }


    try {
        showSpinner(mode === "pdf" ? "Generating PDF…" : "Preparing Print…");

        const industryRes = await axios.get(`/Industry/${industryId}`);
        const industry = industryRes.data;

        const logoBase64 = await getBase64Image(logoE2O);



        // ── Bill By (E2O) ────────────────────────────────────────
        const billByName = "The E2O Technologies";
        const billByAddress = "Madurai, Tamil Nadu";
        const billByPhone = "8973494369";
        const billByEmail = "team@e2o.in";

        // ── Bill To (Industry) ───────────────────────────────────
        const billToName = industry?.industryName || "—";
        const billToAddress = [industry?.addressLine1, industry?.city, industry?.stateOrProvince]
            .filter(Boolean).join(", ") || "—";
        const billToPhone = industry?.phoneNumber || "—";
        const billToEmail = industry?.email || "—";
        const billToGST = industry?.taxIdentificationNo || null;

        // ── Dates ────────────────────────────────────────────────
        const billDate = dayjs.utc(billing.billDate).tz("Asia/Kolkata");
        const startDate = dayjs.utc(billing.startDate).tz("Asia/Kolkata");
        const endDate = dayjs.utc(billing.endDate).tz("Asia/Kolkata");

        const invoiceNo = billing.invoiceNumber || String(billingId);
        const features = billing.features?.map((f) => f.featureName).join(", ") || "—";

        // ── Details rows — handle both "details" and "billDetails" ──
        const detailList = billing.details ?? billing.billDetails ?? [];
        const detailRows = detailList.map((item, i) => `
            <tr>
                <td class="center">${i + 1}</td>
                <td>${item.item ?? "—"}</td>
                <td class="center">${item.qty ?? "—"}</td>
                <td class="right">₹${(item.amount ?? 0).toFixed(2)}</td>
            </tr>
        `).join("");

        // ── Styles ───────────────────────────────────────────────
        const commonStyles = `
            @media print { @page { margin: 0.5cm; } body { margin: 0.5cm; } }
            * { box-sizing: border-box; }
            body {
                font-family: Arial, sans-serif;
                font-size: 13px;
                padding: 24px;
                color: #000;
                background: #fff;
            }
            h2 { font-size: 18px; margin: 0 0 4px; }
            h3 { font-size: 15px; margin: 6px 0; }
            h4 { font-size: 13px; margin: 10px 0 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #999; padding: 7px 10px; vertical-align: top; }
            th { background: #E5E7EB; font-weight: bold; font-size: 12px; }
            .right  { text-align: right; }
            .center { text-align: center; }
            .noborder td { border: none; padding: 4px 10px; }
            .total-row td { font-size: 14px; font-weight: bold; border-top: 2px solid #000; }
            .section-title {
                text-align: center;
                font-size: 15px;
                font-weight: bold;
                letter-spacing: 2px;
                margin: 8px 0;
            }
            .divider-thick { border: none; border-top: 2px solid #000; margin: 6px 0; }
            .divider-thin  { border: none; border-top: 1px solid #ccc; margin: 4px 0; }
        `;

        // ── HTML body ────────────────────────────────────────────
        const bodyHTML = `
           <!-- HEADER -->
                <div style="display:flex; align-items:center; width:100%; margin-bottom:10px;">
                ${logoBase64
                ? `<img src="${logoBase64}" style="height:100px; width:100px; object-fit:contain;" />`
                : `<div style="width:100px;"></div>`
            }
                <div style="flex:1; text-align:center;">
                    <h2>${billByName}</h2>
                    <div style="font-size:12px;">${billByAddress}</div>
                    <div style="font-size:12px;">Ph: ${billByPhone} &nbsp;|&nbsp; ${billByEmail}</div>
                </div>
                <div style="width:100px;"></div>
                </div>
                
            <hr class="divider-thick" />
            <div class="section-title">INVOICE</div>
            <hr class="divider-thin" />

            <!-- INVOICE META -->
            <table>
                <tr>
                    <td><b>Invoice No:</b> ${invoiceNo}</td>
                    <td><b>Date:</b> ${billDate.format("DD MMM YYYY")}</td>
                    <td><b>Time:</b> ${billDate.format("hh:mm A")}</td>
                    <td><b>Billing Type:</b> ${billing.billingType ?? "—"}</td>
                </tr>
            </table>

            <!-- BILL BY / BILL TO -->
            <table style="margin-top:10px;">
                <tr>
                    <td width="50%">
                        <b>Bill By:</b><br/>
                        ${billByName}<br/>
                        ${billByAddress}<br/>
                        Ph: ${billByPhone}<br/>
                        ${billByEmail}
                    </td>
                    <td width="50%">
                        <b>Bill To:</b><br/>
                        ${billToName}<br/>
                        ${billToAddress}<br/>
                        Ph: ${billToPhone}<br/>
                        ${billToEmail}
                        ${billToGST ? `<br/>GSTIN: ${billToGST}` : ""}
                    </td>
                </tr>
            </table>

            <!-- PLAN & VALIDITY -->
            <table style="margin-top:10px;">
                <tr>
                    <td><b>Plan / Features:</b> ${features}</td>
                    <td><b>Start Date:</b> ${startDate.format("DD MMM YYYY")}</td>
                    <td><b>End Date:</b> ${endDate.format("DD MMM YYYY")}</td>
                </tr>
            </table>

            <!-- ITEM DETAILS -->
            <h4 class="section-title" style="margin-top:14px;">Item Details</h4>
            <table>
                <thead>
                    <tr>
                        <th class="center" style="width:40px;">S.No</th>
                        <th>Item</th>
                        <th class="center" style="width:60px;">Qty</th>
                        <th class="right" style="width:120px;">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    ${detailRows || `<tr><td colspan="4" class="center">No items</td></tr>`}
                </tbody>
            </table>

            <!-- SUMMARY -->
            <table class="noborder" style="width:36%; float:right; margin-top:14px;">
                <tr>
                    <td>Sub Total:</td>
                    <td class="right">₹${(billing.totalAmount ?? 0).toFixed(2)}</td>
                </tr>
                <tr>
                    <td>Discount (${billing.discountType ?? ""}):</td>
                    <td class="right">₹${(billing.discount ?? 0).toFixed(2)}</td>
                </tr>
                <tr>
                    <td>GST:</td>
                    <td class="right">₹${(billing.gst ?? 0).toFixed(2)}</td>
                </tr>
                <tr>
                    <td>Round Off:</td>
                    <td class="right">₹${(billing.roundOff ?? 0).toFixed(2)}</td>
                </tr>
                <tr class="total-row">
                    <td><b>Total:</b></td>
                    <td class="right">
                        <b>₹${(billing.totalAmount ?? 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</b>
                    </td>
                </tr>
            </table>

            <div style="clear:both; padding-top:8px;"></div>

            <!-- AUTHORIZED SIGN -->
            <div style="margin-top:60px; text-align:right; font-size:12px;">
                <div style="margin-bottom:40px;">________________________</div>
                Authorized Signatory<br/>
                <b>${billByName}</b>
            </div>
        `;

        // ════════════════════════════════════════════════════════
        // PRINT MODE
        // ════════════════════════════════════════════════════════
        if (mode === "print") {
            const oldFrame = document.getElementById("print-iframe");
            if (oldFrame) oldFrame.remove();

            const iframe = document.createElement("iframe");
            iframe.id = "print-iframe";
            iframe.style.cssText = `
                position:fixed; left:-9999px; top:-9999px;
                width:794px; height:1123px; border:none; visibility:hidden;
            `;
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(`
                <html>
                    <head>
                        <title>Invoice - ${invoiceNo}</title>
                        <style>${commonStyles}</style>
                    </head>
                    <body>${bodyHTML}</body>
                </html>
            `);
            doc.close();

            setTimeout(() => {
                hideSpinner();
                iframe.contentWindow.focus();
                iframe.contentWindow.print();
                setTimeout(() => iframe.remove(), 2000);
            }, 800);

            return;
        }

        // ════════════════════════════════════════════════════════
        // PDF MODE
        // ════════════════════════════════════════════════════════
        if (mode === "pdf") {
            try {
                showSpinner("Downloading PDF…");

                await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
                await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");

                const iframe = document.createElement("iframe");
                iframe.style.cssText = `
                    position:fixed; left:-9999px; top:-9999px;
                    width:794px;  border:none; visibility:hidden;
                `;
                document.body.appendChild(iframe);

                const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
                iframeDoc.open();
                iframeDoc.write(`
                    <html>
                        <head><style>${commonStyles}</style></head>
                        <body style="margin:0;padding:24px;background:#fff;width:794px;box-sizing:border-box;">
                            ${bodyHTML}
                        </body>
                    </html>
                `);
                iframeDoc.close();

                await new Promise((r) => setTimeout(r, 1000));

                const contentHeight = iframeDoc.body.scrollHeight;
                iframe.style.height = `${contentHeight}px`;

                await new Promise((r) => setTimeout(r, 200));

                const canvas = await window.html2canvas(iframeDoc.body, {
                    scale: 2,
                    useCORS: true,
                    allowTaint: true,
                    backgroundColor: "#FFFFFF",
                    width: 794,
                    height: contentHeight,
                    windowWidth: 794,
                });

                document.body.removeChild(iframe);

                const { jsPDF } = window.jspdf;
                const pdf = new jsPDF({ unit: "px", format: "a4", orientation: "portrait" });
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = pdf.internal.pageSize.getHeight();
                const ratio = pdfWidth / canvas.width;
                const scaledH = canvas.height * ratio;
                const imgData = canvas.toDataURL("image/jpeg", 0.95);

                if (scaledH <= pdfHeight) {
                    pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, scaledH);
                } else {
                    let yOffset = 0, remaining = scaledH;
                    while (remaining > 0) {
                        pdf.addImage(imgData, "JPEG", 0, -yOffset, pdfWidth, scaledH);
                        remaining -= pdfHeight;
                        yOffset += pdfHeight;
                        if (remaining > 0) pdf.addPage();
                    }
                }

                pdf.save(`Invoice_${invoiceNo}.pdf`);

            } finally {
                hideSpinner();
            }
        }

    } catch (error) {
        console.error("INVOICE ERROR:", error.message, error);
        hideSpinner();
        message.error(`Failed to generate invoice: ${error.message}`);
    }
};