import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import NoAccessModal from "./NoAccessModal";

// ... keep checkSubscriptionAccess() as-is ...

const ScreenProtectedRoute = ({ screenName, children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  // Remember where the user was BEFORE hitting this restricted route
  const previousPath = useRef(null);

  const { valid } = checkSubscriptionAccess();
  const accessibleScreenNames =
    JSON.parse(localStorage.getItem("accessibleScreenNames")) || [];
  const screenAccess =
    JSON.parse(localStorage.getItem("screenAccesses")) || [];

  const hasAccess =
    !valid
      ? false
      : accessibleScreenNames.length > 0
      ? accessibleScreenNames.includes(screenName)
      : screenAccess.some((s) => s.screenName === screenName);

  // Capture the referrer path once when we detect no access
  useEffect(() => {
    if (!hasAccess && !previousPath.current) {
      // fallback to dashboard if no history
      previousPath.current =
        document.referrer
          ? new URL(document.referrer).pathname
          : "/app/dashboard";
    }
  }, [hasAccess]);

  if (!hasAccess) {
    return (
      <>
        {/* Render a blank background so modal has something to sit on */}
        <div style={{ minHeight: "100vh" }} />
        <NoAccessModal
          open={true}
          onBack={() =>
            navigate(previousPath.current || "/app/dashboard", { replace: true })
          }
        />
      </>
    );
  }

  return children;
};

export default ScreenProtectedRoute;