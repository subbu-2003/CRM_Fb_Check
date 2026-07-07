import { Outlet } from "react-router-dom";
import Navbar from "./StaticNavbar";
import Footer from "./Footer";

const StaticLayout = () => {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-24">
        <Outlet />
      </main>
      <Footer />
    </>
  );
};

export default StaticLayout;
