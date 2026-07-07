import { Outlet, useLocation } from "react-router-dom";
import { useState } from "react";
import Navbar from "../layout/Navbar";
import Sidebar from "../layout/Sidebar";
import bgImage from "../assets/backgroundimage.webp";
import StorageWarningBanner from "../Components/FeatureBasedAccess/StorageWarningBanner";
import SetPasswordBanner from "../Components/FeatureBasedAccess/SetPasswordBanner";

const NAVBAR_HEIGHT = 56;
const SIDEBAR_WIDTH = 240;
const SIDEBAR_COLLAPSED = 90;

const Layout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  // Routes where background image should be disabled
  const noBackgroundRoutes = ["/"];
  const isNoBackground = noBackgroundRoutes.includes(location.pathname);

  return (
<>
  <Navbar collapsed={collapsed} setCollapsed={setCollapsed} />

  <div
    style={{
      display: "flex",
      height: "100vh",
      marginTop: 56,
      overflow: "hidden",
    }}
  >
    <Sidebar collapsed={collapsed} />

    <main
      style={{
        flex: 1,
        overflow: "auto",
        padding: 24,
        backgroundImage: isNoBackground
          ? "none"
          : `linear-gradient(rgba(0,0,0,.4), rgba(0,0,0,.4)), url(${bgImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <SetPasswordBanner />
      <StorageWarningBanner />
      <Outlet />
    </main>
  </div>
</>



  );
};

export default Layout;