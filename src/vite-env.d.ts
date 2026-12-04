/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_MODE?: "demo" | "aws";
  readonly VITE_AI_MODE?: "mock" | "bedrock" | "ollama";
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_OLLAMA_BASE_URL?: string;
  readonly VITE_OLLAMA_MODEL?: string;
  readonly VITE_COGNITO_AUTHORITY?: string;
  readonly VITE_COGNITO_CLIENT_ID?: string;
  readonly VITE_COGNITO_DOMAIN?: string;
  readonly VITE_DEMO_API_SIMULATE_ERRORS?: "true" | "false";
  readonly VITE_BASE_PATH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
