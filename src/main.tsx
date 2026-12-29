import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyLightMode } from "./lib/lightMode";

// Modo ligero (diagnóstico): apagado por defecto; se lee en cada arranque.
applyLightMode();

createRoot(document.getElementById("root")!).render(<App />);
