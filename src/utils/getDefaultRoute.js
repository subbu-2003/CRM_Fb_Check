const SCREEN_ROUTES = {
  Dashboard: "/app/dashboard",
  Projects: "/app/projects",
  Task: "/app/tasks",
  Leads: "/app/leads",
  Contacts: "/app/contacts",
  Products: "/app/product",
  Expenses: "/app/expenses",
  Modules: "/app/modules",
  Sales: "/app/sales",
  Employee: "/app/employee",
  Asset: "/app/asset",
  Reports: "/app/reports",
  Settings: "/app/settings",
  ActivityLog: "/app/ActivityLog",
};

const SCREEN_PRIORITY = [
  "Dashboard", "Projects", "Task", "Leads", "Contacts", "Products",
  "Expenses", "Modules", "Sales", "Employee", "Reports", "Settings", "ActivityLog",
];

export const getDefaultRoute = (screenAccesses = []) => {
  for (const name of SCREEN_PRIORITY) {
    const hasAccess = screenAccesses.some((s) => s.screenName === name);
    if (hasAccess && SCREEN_ROUTES[name]) return SCREEN_ROUTES[name];
  }
  return "/app/dashboard";
};