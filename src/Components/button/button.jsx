import React from "react";
import "./button.css";

const Button = ({
  icon,
  text = "",
  onClick,
  disabled = false,
}) => {
  return (
    <button
      style={{ fontSize: 17 }}
      className="custom-btn mx-2 text-white flex items-center gap-2 px-4 py-2 fw-bold"
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
      <span className="btn-inner">{text}</span>
    </button>
  );
};

export default Button;