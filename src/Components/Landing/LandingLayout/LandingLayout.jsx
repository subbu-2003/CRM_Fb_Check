import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import LandingNavbar from "./LandingNavbar";
import LandingFooter from "./LandingFooter";

const LandingLayout = () => {
  useEffect(() => {
    document.body.classList.add("landing-active");
    return () => {
      document.body.classList.remove("landing-active");
    };
  }, []);

  return (
    <>
      <LandingNavbar />
      <main className="min-h-screen pt-24">
        <Outlet />
      </main>
      <LandingFooter />
    </>
  );
};

export default LandingLayout;