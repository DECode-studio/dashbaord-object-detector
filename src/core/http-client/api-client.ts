export interface ApiErrorPayload {
  readonly message: string;
  readonly code: string;
  readonly details?: unknown;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

function isErrorPayload(value: unknown): value is ApiErrorPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record["message"] === "string" && typeof record["code"] === "string";
}

export interface RequestOptions {
  readonly signal?: AbortSignal;
  readonly headers?: Record<string, string>;
}

export class ApiClient {
  async get<T>(url: string, options?: RequestOptions): Promise<T> {
    return this.request<T>(url, {
      method: "GET",
      signal: options?.signal,
      headers: options?.headers,
    });
  }

  async postJson<TResponse, TBody>(
    url: string,
    body: TBody,
    options?: RequestOptions,
  ): Promise<TResponse> {
    return this.request<TResponse>(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      body: JSON.stringify(body),
      signal: options?.signal,
    });
  }

  async postFormData<TResponse>(
    url: string,
    formData: FormData,
    options?: RequestOptions,
  ): Promise<TResponse> {
    return this.request<TResponse>(url, {
      method: "POST",
      body: formData,
      signal: options?.signal,
      headers: options?.headers,
    });
  }

  async patchJson<TResponse, TBody>(
    url: string,
    body: TBody,
    options?: RequestOptions,
  ): Promise<TResponse> {
    return this.request<TResponse>(url, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      body: JSON.stringify(body),
      signal: options?.signal,
    });
  }

  async putJson<TResponse, TBody>(
    url: string,
    body: TBody,
    options?: RequestOptions,
  ): Promise<TResponse> {
    return this.request<TResponse>(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      body: JSON.stringify(body),
      signal: options?.signal,
    });
  }

  async delete<TResponse>(url: string, options?: RequestOptions): Promise<TResponse> {
    return this.request<TResponse>(url, {
      method: "DELETE",
      signal: options?.signal,
      headers: options?.headers,
    });
  }

  private async request<T>(url: string, init: RequestInit): Promise<T> {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") ?? "";
    const parsed: unknown = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      if (isErrorPayload(parsed)) {
        throw new ApiClientError(response.status, parsed);
      }
      throw new ApiClientError(response.status, {
        message: typeof parsed === "string" && parsed.length > 0 ? parsed : `HTTP ${response.status}`,
        code: "HTTP_ERROR",
      });
    }

    return parsed as T;
  }
}

export const apiClient = new ApiClient();
