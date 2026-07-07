import { BASE_URL } from "../Axios";

export const generatePrintableHeader = () => {
  const logoPath = localStorage.getItem("industryLogo") || "";
  const logo = logoPath ? `${BASE_URL}${logoPath}` : "";
  const branchDetails = JSON.parse(localStorage.getItem("branchDetails") || "{}");
const addressAlignment = (localStorage.getItem("addressAlignment") || "left").toLowerCase();

  const justifyContentMap = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
  };

  const textAlignMap = {
    left: "left",
    center: "center",
    right: "right",
  };

  return `
    <style>
      .watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        width: 700px;
        height: 700px;
        transform: translate(-50%, -50%);
        opacity: 0.08;
        z-index: 0;
        pointer-events: none;
      }
      .watermark img {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
      .content {
        position: relative;
        z-index: 1;
      }
    </style>

    ${logo ? `
      <div class="watermark">
        <img src="${logo}" alt="Watermark Logo" />
      </div>
    ` : ""}

    <div class="content">
      <table class="header-table" style="
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
        border: none;
      ">
        <tr>
          <td style="padding: 5px; border: none;">
            <div style="
              display: flex;
              align-items: center;
              gap: 10px;
              justify-content: ${justifyContentMap[addressAlignment]};
              width: 100%;
              flex-direction: ${addressAlignment === "right" ? "row-reverse" : "row"};
              min-height: 90px;
            ">
              ${
                logo
                  ? `<img src="${logo}" alt="Company Logo" style="width: 80px; height: auto;" />`
                  : ""
              }

              <div style="
                display: flex;
                flex-direction: column;
                text-align: ${textAlignMap[addressAlignment]};
                flex: ${addressAlignment === "right" ? 1 : "unset"};
                border: none;
              ">
                <h2 style="font-size: 16px; font-weight: bold; margin: 0;">
                  ${branchDetails?.industryName || ""}
                </h2>
                <div style="font-size: 12px; margin: 1px 0;">
                  ${branchDetails?.addressLine1 || ""} ${branchDetails?.addressLine2 || ""}
                </div>
                <div style="font-size: 12px; margin: 1px 0;">
                  ${branchDetails?.city || ""} - ${branchDetails?.postalCode || ""}, ${branchDetails?.stateOrProvince || ""}
                </div>
                ${
                  (branchDetails?.phoneNumber || branchDetails?.email)
                    ? `<div style="font-size: 12px; margin: 1px 0;">
                        ${branchDetails?.phoneNumber ? `Ph - ${branchDetails.phoneNumber}` : ""}
                        ${(branchDetails?.phoneNumber && branchDetails?.email) ? " | " : ""}
                        ${branchDetails?.email ? `Email - ${branchDetails.email}` : ""}
                      </div>`
                    : ""
                }
                ${
                  branchDetails?.taxIdentificationNo
                    ? `<div style="font-size: 12px; margin: 1px 0;">
                        GSTIN - ${branchDetails.taxIdentificationNo}
                      </div>`
                    : ""
                }
              </div>
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;
};