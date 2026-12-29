import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { applyLightMode } from "./lib/lightMode";
import { initPerfDiagnostics } from "./lib/perfDiagnostics";

// Modo ligero (diagnóstico): apagado por defecto; se lee en cada arranque.
applyLightMode();
// Diagnóstico de rendimiento: apagado por defecto; sin coste si está apagado.
initPerfDiagnostics();

createRoot(document.getElementById("root")!).render(<App />);
