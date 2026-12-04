import { MockAiProvider } from "./MockAiProvider";
import { ApiBedrockProvider } from "./ApiBedrockProvider";
import { OllamaAiProvider } from "./OllamaAiProvider";
import type { AiProvider } from "./aiProvider";

export const aiMode = import.meta.env.VITE_AI_MODE ?? "mock";

function createAiProvider(): { provider: AiProvider; label: string } {
  if (aiMode === "mock") {
    return { provider: new MockAiProvider(), label: "Demo AI · simulated" };
  }
  if (aiMode === "bedrock") {
    return {
      provider: new ApiBedrockProvider(import.meta.env.VITE_API_BASE_URL ?? "/"),
      label: "Amazon Bedrock · server",
    };
  }
  if (aiMode === "ollama") {
    return {
      provider: new OllamaAiProvider(
        import.meta.env.VITE_OLLAMA_BASE_URL ?? "http://localhost:11434",
        import.meta.env.VITE_OLLAMA_MODEL ?? "llama3.1:8b",
      ),
      label: "Ollama AI · local",
    };
  }
  throw new Error(
    `The ${aiMode} AI provider is not available in this demo build.`,
  );
}

const selectedProvider = createAiProvider();
export const aiProvider = selectedProvider.provider;
export const aiProviderLabel = selectedProvider.label;
