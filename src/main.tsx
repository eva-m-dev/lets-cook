import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./styles/app.css";
import App from "./App.tsx";
import { AppStateProvider } from "./state/AppStateProvider";
import { AuthGate } from "./services/auth/AuthGate";
import { getAccessToken } from "./services/auth/cognito";
import { setBackendAccessTokenProvider } from "./services/api/aws/backendClient";

setBackendAccessTokenProvider(getAccessToken);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthGate>
      <HashRouter>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </HashRouter>
    </AuthGate>
  </StrictMode>,
);
