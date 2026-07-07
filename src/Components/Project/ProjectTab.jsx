import React from "react";
import { Tabs } from "antd";
import { useNavigate, useLocation, Outlet } from "react-router-dom";

const ProjectTab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const roleName = localStorage.getItem("roleName") || "";
  const isAdmin = roleName.toLowerCase() === "admin";

  const baseTabs = [
    { key: "home", path: "", label: "Project Dashboard" },
    { key: "projects", path: "projects", label: "Projects" },
    { key: "projecttasks", path: "projecttasks", label: "Tasks" },
    ...(isAdmin
      ? [{ key: "mytasks", path: "mytasks", label: "My Tasks" }]
      : []),
  ];

  const pathParts = location.pathname.split("/");
  const section = pathParts[3];
  const projectId = pathParts[4];

  let tabRoutes = [...baseTabs];

  // ✅ add dynamic tab
  if (section === "projectdetail" && projectId) {
    tabRoutes.push({
      key: `project-${projectId}`,
      path: `projectdetail/${projectId}`,
      label: location.state?.projectName || `Project ${projectId}`,
    });
  }

  // ✅ IMPORTANT FIX — set active tab properly
  let activeTab = "home";

  if (section === "projectdetail" && projectId) {
    activeTab = `project-${projectId}`;
  } else {
    const found = tabRoutes.find(
      (t) => location.pathname === `/app/projects/${t.path}`
    );
    if (found) activeTab = found.key;
  }

  const handleTabChange = (key) => {
    const tab = tabRoutes.find((t) => t.key === key);
    if (tab) navigate(`/app/projects/${tab.path}`);
  };

  return (
    <>
      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        className="custom-tabs"
        items={tabRoutes.map(({ key, label }) => ({
          key,
          label: (
            <span style={{ color: "#fff" }}>
              {label}
            </span>
          ),
        }))}
      />
      <Outlet />
    </>
  );
};

export default ProjectTab;