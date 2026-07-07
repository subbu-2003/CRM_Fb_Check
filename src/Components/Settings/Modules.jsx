import React, { useState } from "react";
import { Card, Row, Col, Input } from "antd";
import EmployeeModal from "../PopModules/Employee";
import LeadModal from "../PopModules/Lead";
import ContactModal from "../PopModules/Contact";
import RoleModal from "../PopModules/Role";
import ProjectModal from "../PopModules/Project";
import TaskModal from "../PopModules/Task";
import ExpenseModal from "../PopModules/Expense";
import ProductModal from "../PopModules/Product";
import PurchaseModal from "../PopModules/Purchase";
import SalesOrderModal from "../PopModules/Saleorder"
import QuotationModal from "../PopModules/Quotation";
import InvoiceModal from "../PopModules/Invoice"
import Asset from "../Asset/Asset";
import AssetModal from "../PopModules/Assets";

const { Search } = Input;
const industryType = localStorage.getItem("industryType");

const purchasedFeatureIds = (localStorage.getItem("featureIds") || "")
  .split(",")
  .map(Number)
  .filter(Boolean);

const hasFeature1 = purchasedFeatureIds.includes(1);
const hasFeature2 = purchasedFeatureIds.includes(2);
const hasFeature3 = purchasedFeatureIds.includes(3);

/* ===================== MODULES ===================== */
const REPORT_MODULES = [
  {
    title: "Growth",
    items: ["Leads", "Contacts"],
  },
  {
    title: "Operations",
    items: ["Products", "Expense"],
  },
  {
    title: "Commercial",
    items: [
      industryType?.toLowerCase() === "service" ? "Proposal" : "Quotation",
      "Sales",
      "Purchase",
      "Invoice",
    ],
  },
  {
    title: "People",
    items: ["Employee", "Assets"],
  },
  {
    title: "Delivery",
    items: ["Projects", "Task"],
  },
].map((module) => {
  let items = module.items;

  if (hasFeature1 && !hasFeature2 && !hasFeature3) {
    // Feature 1: only Leads
    items = items.filter((item) => item === "Leads");
  } else if (hasFeature2 && !hasFeature3) {
    // Feature 2: Leads, Contacts, Products, Expense, Projects, Task, Assets — no Commercial, no Employee
    items = items.filter((item) =>
      ["Leads", "Contacts", "Products", "Expense", "Projects", "Task", "Assets"].includes(item)
    );
  } else if (hasFeature3) {
    // Feature 3: everything (Commercial + Employee + all previous)
    items = module.items;
  }

  return { ...module, items };
}).filter((module) => module.items.length > 0);

const Modules = () => {
  const [employeeOpen, setEmployeeOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false); 
  const [contactOpen, setContactOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [saleorderOpen, setSaleorderOpen] = useState(false);
  const [quotationOpen, setQuotationOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);
   const [searchText, setSearchText] = useState("");

  const modalMap = {
  Employee: setEmployeeOpen,
  Leads: setLeadOpen,
  Contacts: setContactOpen,
  Roles: setRoleOpen,
  Projects: setProjectOpen,
  Task: setTaskOpen,
  Expense: setExpenseOpen,
  Products: setProductOpen,
  Purchase : setPurchaseOpen,
  Sales: setSaleorderOpen,
  Proposal: setQuotationOpen,
  Quotation: setQuotationOpen,
  Invoice: setInvoiceOpen,
  Assets: setAssetOpen,
};

const handleItemClick = (item) => {
  modalMap[item]?.(true) ?? console.log(`${item} clicked`);
};

const filteredModules = REPORT_MODULES.map((module) => {
  const titleMatches = module.title.toLowerCase().includes(searchText.toLowerCase());
  
  // If title matches, show ALL items; otherwise filter items
  const filteredItems = titleMatches
    ? module.items
    : module.items.filter((item) =>
        item.toLowerCase().includes(searchText.toLowerCase())
      );

  return { ...module, items: filteredItems };
}).filter((module) => module.items.length > 0);

  return (
    <div
      style={{
        margin: 16,
        padding: 24,
        background: "#fff",
        borderRadius: 12,
        boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
      }}
    >
      {/* HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
        <h1>Modules</h1>
        <Search
        placeholder="Search"
        style={{ width: 200, height: 32 }}
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        allowClear
      />
      </div>

      {/* MODULE CARDS */}
      <Row gutter={[20, 20]}>
        {filteredModules.map((module) => (
          <Col xs={24} sm={12} lg={6} key={module.title} className="custom-">
            <Card
              title={module.title}
              headStyle={{  background:
          "linear-gradient(90deg, #0b1d3a 0%, #11498d 100%)", color: "#fff", fontWeight: 600 }}
              className="custom-tab"
              
            >
              {module.items.map((item) => (
                <div
                  key={item}
                  onClick={() => handleItemClick(item)}
                  style={{ color: "#1677ff", marginBottom: 10, cursor: "pointer" }}
                >
                  {item}
                </div>
              ))}
            </Card>
          </Col>
        ))}
      </Row>

      <EmployeeModal
        open={employeeOpen}
        onClose={() => setEmployeeOpen(false)}
      />

      <ContactModal
  open={contactOpen}
  onClose={() => setContactOpen(false)}
/>

<LeadModal
  open={leadOpen}
  onClose={() => setLeadOpen(false)}
/>
   <RoleModal
  open={roleOpen}
  onClose={() => setRoleOpen(false)}
/>
<ProjectModal
  open={projectOpen}
  onClose={() => setProjectOpen(false)}
/>
<TaskModal
  open={taskOpen}
  onClose={() => setTaskOpen(false)}
/>
<ExpenseModal
  open={expenseOpen}
  onClose={() => setExpenseOpen(false)}
/>

<ProductModal
  open={productOpen}
  onClose={() => setProductOpen(false)}
/>

<PurchaseModal
  open={purchaseOpen}
  onClose={() => setPurchaseOpen(false)}
/>
<SalesOrderModal
  open={saleorderOpen}
  onClose={() => setSaleorderOpen(false)}
/>
<QuotationModal
  open={quotationOpen}
  onClose={() => setQuotationOpen(false)}
/>
<InvoiceModal
  open={invoiceOpen}
  onClose={() => setInvoiceOpen(false)}
/>

<AssetModal
  open={assetOpen}
  onClose={() => setAssetOpen(false)}
/>

    </div>
  );
};

export default Modules;