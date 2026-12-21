// The starting point. It loads the styles and draws <App /> into the
// <div id="root"> in index.html. <BrowserRouter> lets the app have pages
// with their own addresses (/, /login, /orders/new).
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
