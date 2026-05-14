import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./style.css";

const rootEl = document.querySelector("#app");
if (!rootEl) {
  throw new Error('Missing root element "#app"');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
