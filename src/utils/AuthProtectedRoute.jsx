import { Navigate, useLocation } from "react-router-dom";

const AuthProtectedRoute = ({ children }) => {
  const location = useLocation();

  const token = localStorage.getItem("token");
  const adminToken = localStorage.getItem("adminToken");

  const isAdminLogin = location.pathname === "/admin/login";
  const isUserLogin = location.pathname === "/login";

  // ✅ ADD HERE
  if (isAdminLogin && adminToken) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (isUserLogin && token) {
    return <Navigate to="/" replace />;
  }

  if (location.pathname.startsWith("/admin")) {
    if (!adminToken) {
      return <Navigate to="/admin/login" replace />;
    }
    return children;
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default AuthProtectedRoute;



// import { Navigate, useLocation } from "react-router-dom";
// import { jwtDecode } from "jwt-decode";

// const AuthProtectedRoute = ({ children }) => {
//   const location = useLocation();
//   const token = localStorage.getItem("token");

//   // ❌ No token → go login
//   if (!token) {
//     return <Navigate to="/login" state={{ from: location }} replace />;
//   }

//   // ✅ Check token expiry
//   try {
//     const decoded = jwtDecode(token);
//     const currentTime = Date.now() / 1000;
//     console.log(currentTime);

//     if (decoded.exp < currentTime) {
//       localStorage.removeItem("token");
//       return <Navigate to="/login" state={{ from: location }} replace />;
//     }
//   } catch (error) {
//     // invalid token
//     localStorage.removeItem("token");
//     return <Navigate to="/login" state={{ from: location }} replace />;
//   }

//   // ✅ Token valid → allow page
//   return children;
// };

// export default AuthProtectedRoute;