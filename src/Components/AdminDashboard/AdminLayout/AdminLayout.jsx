import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import AdminNavbar from "./AdminNavbar";
import AdminSidebar from "./AdminSidebar";
import bg0 from "../../../assets/backgroundimage.webp";

const NAVBAR_HEIGHT = 56;
const SIDEBAR_WIDTH = 240;
const SIDEBAR_COLLAPSED = 90;

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  // Routes where background image should be disabled
  const noBackgroundRoutes = ["/"];
  const isNoBackground = noBackgroundRoutes.includes(location.pathname);

  return (
<>
  <AdminNavbar collapsed={collapsed} setCollapsed={setCollapsed} />

  <div
    style={{
      display: "flex",
      height: "100vh",
      marginTop: 56,
      overflow: "hidden",
    }}
  >
    <AdminSidebar collapsed={collapsed} />

    <main
      style={{
        flex: 1,
        overflow: "auto",
        padding: 24,
        backgroundImage: isNoBackground
          ? "none"
          : `linear-gradient(rgba(0,0,0,.4), rgba(0,0,0,.4)), url(${bg0})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <Outlet />
    </main>
  </div>
</>



  );
};

export default AdminLayout;
