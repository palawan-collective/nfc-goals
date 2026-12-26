import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./merqato/merqato.css";
import "./merqato/platform-features.css";
import "./merqato/guest.css";
import "./merqato/dashboard.css";
import "./merqato/admin.css";
import "./merqato/access.css";
import "./merqato/agent.css";
import "./merqato/pricing.css";
import "./merqato/basics.css";
import "./merqato/responsive.css";

createRoot(document.getElementById("root")!).render(<App />);
