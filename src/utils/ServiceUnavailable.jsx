import { useNavigate } from "react-router-dom";


const ServiceUnavailable = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100vh",
      textAlign: "center",
      padding: "2rem",
      fontFamily: "sans-serif"
    }}>
      <h1 style={{ fontSize: "4rem", margin: 0 }}>🚧</h1>
      <h2>We'll be back soon!</h2>
      <p style={{ color: "#666", maxWidth: "400px" }}>
        Our backend is currently under maintenance. Please try again in a few minutes.
      </p>
      <button onClick={() => navigate(-1)}
        style={{
          marginTop: "1rem",
          padding: "0.6rem 1.4rem",
          background: "#4f46e5",
          color: "#fff",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer"
        }}>
        Go Back
      </button>
    </div>
  );
};

export default ServiceUnavailable;