import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router';
import Layout from './Components/layout';
import ChatGrid from './Components/Chat/ChatGrid';
import Files from './Components/Files/files';
import './App.css';
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <Router>
      <Routes>
        <Route
          path={"/"}
          element={<Layout><ChatGrid /></Layout>}
        />
      </Routes>
      <Routes>
        <Route
          path={"/knowledgebase"}
          element={<Layout><Files /> </Layout>}
        />
      </Routes>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </Router>
    
  );
}

export default App;
