export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function fetchApi<T>(
  endpoint: string,
  options?: RequestInit & { skipAuth?: boolean; suppressError?: boolean },
): Promise<T | null> {
  const { skipAuth, suppressError, ...requestInit } = options ?? {};
  const token =
    !skipAuth && typeof window !== "undefined"
      ? localStorage.getItem("token") ||
        localStorage.getItem("access_token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("jwt")
      : null;

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000"}${endpoint}`,
      {
        ...requestInit,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...requestInit.headers,
        },
      },
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = Array.isArray(errorData.message)
        ? errorData.message[0]
        : errorData.message || "Something went wrong";

      // Handle auth errors - clear token if 401 or 403
      if ((response.status === 401 || response.status === 403) && typeof window !== "undefined") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
      }

      if (suppressError) {
        console.warn(`API Warning [${response.status}]: ${errorMessage}`);
        return null;
      }

      throw new ApiError(errorMessage, response.status);
    }

    const text = await response.text();
    return text ? (JSON.parse(text) as T) : null;
  } catch (error) {
    if (suppressError) {
      console.warn("API Error (suppressed):", error instanceof Error ? error.message : error);
      return null;
    }
    throw error;
  }
}