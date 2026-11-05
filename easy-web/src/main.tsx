import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Links antigos (inclusive os enviados a clientes) usavam /#/rota.
if (window.location.hash.startsWith("#/")) {
  window.history.replaceState(null, "", window.location.hash.slice(1));
}

createRoot(document.getElementById("root")!).render(<App />);
