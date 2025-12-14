import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Force update title to ensure it's correct even if HTML is cached
document.title = "Number Hunt";

createRoot(document.getElementById("root")!).render(<App />);
