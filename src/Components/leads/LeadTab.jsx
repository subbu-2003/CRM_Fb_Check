import React, { useState, createContext, useContext } from "react";
import { Tabs, Tooltip } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { TableOutlined, AppstoreOutlined } from "@ant-design/icons";

// ─────────────────────────────────────────────────────────────────
//  Context — lets LeadPage read/write viewMode without prop-drilling
// ─────────────────────────────────────────────────────────────────
export const LeadViewContext = createContext({
  viewMode:    "table",
  setViewMode: () => {},
});
export const useLeadView = () => useContext(LeadViewContext);

// ─────────────────────────────────────────────────────────────────
//  LeadManagement
// ─────────────────────────────────────────────────────────────────
const LeadManagement = () => {
  const navigate  = useNavigate();
  const location  = useLocation();

  const [viewMode, setViewMode] = useState("table");

  const tabRoutes = [
    { key: "leads",    path: "",         label: "Lead Dashboard" },
    { key: "list",     path: "list",     label: "Leads"          },
    { key: "reminder", path: "reminder", label: "Reminders"      },
  ];

  const currentPath = location.pathname.split("/")[3] || "";
  const activeTab   = tabRoutes.find((t) => t.path === currentPath)?.key || "leads";

  // ✅ Toggle only appears on the "Leads" list tab, NOT the dashboard tab
  const isListTab = activeTab === "list";

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/leads/${tab.path}`);
  };

  const toggleBtn = (mode) => ({
    display:        "flex",
    alignItems:     "center",
    justifyContent: "center",
    width:          32,
    height:         32,
    borderRadius:   7,
    border:         "none",
    cursor:         "pointer",
    transition:     "background 0.18s, color 0.18s",
    background:     viewMode === mode ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.10)",
    color:          viewMode === mode ? "#1677ff"               : "rgba(255,255,255,0.80)",
  });

  return (
    <LeadViewContext.Provider value={{ viewMode, setViewMode }}>
      <div style={{ display: "flex", flexDirection: "column" }}>

        {/* ── Header row: tabs on left, view toggle on right ── */}
        <div style={{ display: "flex", alignItems: "stretch" }}>

          <div style={{ flex: 1 }}>
            <Tabs
              activeKey={activeTab}
              onChange={handleTabChange}
              className="custom-tabs"
              style={{ marginBottom: 0 }}
              items={tabRoutes.map(({ key, label }) => ({
                key,
                label: <span style={{ color: "#fff" }}>{label}</span>,
              }))}
            />
          </div>

          {/* View toggle — only on Leads list tab */}
          {isListTab && (
            <div style={{
              display:    "flex",
              alignItems: "center",
              gap:        4,
              padding:    "0 14px",
              marginBottom: 1,
            }}>
              <Tooltip title="Table view">
                <button onClick={() => setViewMode("table")} style={toggleBtn("table")}>
                  <TableOutlined style={{ fontSize: 15 }} />
                </button>
              </Tooltip>
              <Tooltip title="Kanban view">
                <button onClick={() => setViewMode("kanban")} style={toggleBtn("kanban")}>
                  <AppstoreOutlined style={{ fontSize: 15 }} />
                </button>
              </Tooltip>
            </div>
          )}
        </div>

        {/* Page content */}
        <Outlet />
      </div>
    </LeadViewContext.Provider>
  );
};

export default LeadManagement;