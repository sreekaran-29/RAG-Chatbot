import React from "react";

const DeepgramCallButton = ({ onClick, disabled }) => {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="d-flex align-items-center justify-content-center ms-1"
            style={{
                width: "50px",
                height: "50px",
                borderRadius: "50%",
                border: "none",
                background: "#000", 
                boxShadow: "0 0 4px rgba(0,0,0,0.2)",
                cursor: "pointer",
                transition: "0.2s",
            }}
        >
            <svg
                width="25"
                height="25"
                viewBox="0 0 20 20"
                xmlns="http://www.w3.org/2000/svg"
            >
                <rect x="2" y="7" width="2" height="6" rx="1" fill="#fff"></rect>
                <rect x="6" y="5" width="2" height="10" rx="1" fill="#fff"></rect>
                <rect x="10" y="3" width="2" height="14" rx="1" fill="#fff"></rect>
                <rect x="14" y="5" width="2" height="10" rx="1" fill="#fff"></rect>
                <rect x="18" y="7" width="2" height="6" rx="1" fill="#fff"></rect>
            </svg>
        </button>
    );
};

export default DeepgramCallButton;