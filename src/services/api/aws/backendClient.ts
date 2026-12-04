export class BackendRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "BackendRequestError";
  }
}

export async function requestBackend<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  if (!baseUrl.trim()) {
    throw new Error("VITE_API_BASE_URL is required for AWS-backed providers.");
  }

  const headers = new Headers(init?.headers);
  const token = await accessTokenProvider?.();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`,
    { ...init, headers },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new BackendRequestError(
      detail || `Backend request failed with status ${response.status}.`,
      response.status,
    );
  }
  return (await response.json()) as T;
}
let accessTokenProvider: (() => Promise<string | undefined>) | undefined;

export function setBackendAccessTokenProvider(provider: () => Promise<string | undefined>): void {
  accessTokenProvider = provider;
}

