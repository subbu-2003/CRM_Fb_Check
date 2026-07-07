export const getFirstAccessibleRoute = () => {
  const screenAccess =
    JSON.parse(localStorage.getItem("screenAccesses")) || [];

  const routeMap = {
    ActivityLog:"Activity Log",
    Dashboard: "dashboard",
    Leads: "leads",
    Contacts: "contacts",
    "Task List": "tasks",
    Products: "products",
    Expenses: "expense",
    Projects: "projects",
    Modules: "modules",
    Sales: "sales",
    Employee: "employee",
    Asset : "asset",
   
   Brand: "brands",
   Category: "categorys",
   Settings: "settings",
   // Add more mappings as needed
  };

  for (let screen of screenAccess) {
    if (routeMap[screen.screenName]) {
      return routeMap[screen.screenName];
    }
  }

  return "dashboard"; // fallback
};
