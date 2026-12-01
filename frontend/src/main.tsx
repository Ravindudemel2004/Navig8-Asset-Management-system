import "@fontsource/dm-serif-display/latin-400.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-700.css";
import "./shared/theme/theme";
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { previewEnabled } from "./shared/api/preview";
import "./index.css";

async function bootstrap() {
  if (previewEnabled) {
    const { worker } = await import("./mocks/browser");
    await worker.start({ quiet: true, onUnhandledRequest: "bypass" });
  }
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
void bootstrap();
