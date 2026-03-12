import { useState } from "react";
import { NavLink } from "react-router";


export default function SideNavBar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div
        className="d-none d-lg-block text-white vh-100 p-3 col-auto"
        style={{ width: "250px", position: "fixed", top: 0, left: 0, backgroundColor: "rgb(38, 69, 98)" }}>
        <h4 className="text-center">RAG Chatbot</h4>
        <hr className="mb-3 mt-3" />
        <ul className="nav flex-column">
          <li className="nav-item mb-2">
            <NavLink className="nav-link text-white fs-5" to="/"><i className="bi bi-chat-dots me-2"></i>Chat</NavLink>
          </li>
          <li className="nav-item mb-2">
            <NavLink className="nav-link text-white fs-5" to='/knowledgebase'><i className="bi bi-journal-text me-2"></i>Knowledge</NavLink>
          </li>
        </ul>
      </div>

      <div
        className={`offcanvas offcanvas-start ${isOpen ? "show" : ""}`}
        style={{ width: "250px" }}
      >
        <div className="offcanvas-header pb-2" style={{ backgroundColor: "rgb(38, 69, 98)" }}>
          <h5 className="offcanvas-title text-white mx-auto h3" >RAG Chatbot</h5>
        </div>
        <div className="offcanvas-body text-white px-0 py-1" style={{ backgroundColor: "rgb(38, 69, 98)" }}>
          <ul className="nav flex-column">
            <li className="nav-item mb-2">
              <NavLink className="nav-link text-white fs-5" to="/"><i className="bi bi-chat-dots me-2"></i>Chat</NavLink>
            </li>
            <li className="nav-item mb-2">
              <NavLink className="nav-link text-white fs-5" to='/knowledgebase'><i className="bi bi-journal-text me-2"></i>Knowledge</NavLink>
            </li>
          </ul>
        </div>
      </div>
      {isOpen && (
        <div
          className="offcanvas-backdrop fade show"
          onClick={() => setIsOpen(false)}
        ></div>
      )}
    </>
  );
}
