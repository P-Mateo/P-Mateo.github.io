import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

// Le monde 3D commence a se telecharger tout de suite, sauf en version rapide.
if (window.location.hash !== "#rapide") void import("./world/World").catch(() => {});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
