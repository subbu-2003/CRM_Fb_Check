import { Navigate, useLocation } from "react-router-dom";

/**
 * Returns true if trial has ended and no active subscription.
 */
const isTrialExpired = () => {
  try {
    const subRaw = localStorage.getItem("subscriptionInfo");
    if (!subRaw) return false;

    const sub = JSON.parse(subRaw);
    const now = new Date();

    if (sub.isTrial === 1 || sub.isTrial === true) {
      const trialEnd = sub.trialEndDate ? new Date(sub.trialEndDate) : null;
      if (trialEnd && now > trialEnd) {
        return true;
      }
    }

    if (sub.isActiveSubscription === 1 || sub.isActiveSubscription === true) {
      const endDate = sub.endDate ? new Date(sub.endDate) : null;
      if (endDate && now > endDate) {
        return true;
      }
    }

    return false;
  } catch {
    return false;
  }
};

const AuthProtectedRoute = ({ children }) => {
  const location = useLocation();

  const token = localStorage.getItem("token");
  const adminToken = localStorage.getItem("adminToken");

  if (location.pathname.startsWith("/admin")) {
    if (!adminToken) {
      return <Navigate to="/admin/login" replace />;
    }
    return children;
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // If trial/subscription has expired, redirect to upgrade page
  // Allow /upgrade itself to pass through to avoid redirect loop
  if (!location.pathname.startsWith("/upgrade") && isTrialExpired()) {
    return <Navigate to="/upgrade" replace />;
  }

  return children;
};

export default AuthProtectedRoute;