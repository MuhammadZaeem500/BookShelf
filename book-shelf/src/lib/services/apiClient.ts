/**
 * Base API Client for BookShelf Frontend
 * Handles all HTTP requests with authentication, error handling, and type safety
 */

import { ApiError, ApiResponse } from "@/types/api";

class ApiClient {
  private baseUrl: string;
  private defaultHeaders: HeadersInit = {
    "Content-Type": "application/json",
  };

  constructor(baseUrl?: string) {
    this.baseUrl =
      baseUrl ||
      (typeof window !== "undefined"
        ? (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000")
        : "http://localhost:3000");
  }

  /**
   * Get authorization token from localStorage
   */
  private getToken(): string | null {
    if (typeof window === "undefined") return null;

    return (
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("jwt")
    );
  }

  hasAuthToken(): boolean {
    return Boolean(this.getToken());
  }

  /**
   * Build request headers with authentication
   */
  private getHeaders(customHeaders?: HeadersInit): HeadersInit {
    const token = this.getToken();
    return {
      ...this.defaultHeaders,
      ...(token && { Authorization: `Bearer ${token}` }),
      ...customHeaders,
    };
  }

  /**
   * Parse error response
   */
  private async parseErrorResponse(response: Response): Promise<string> {
    try {
      const errorData = await response.json();
      if (Array.isArray(errorData.message)) {
        return errorData.message[0];
      }
      return errorData.message || errorData.error || "Something went wrong";
    } catch {
      return `HTTP Error: ${response.status}`;
    }
  }

  /**
   * Make a GET request
   */
  async get<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: "GET" });
  }

  /**
   * Make a POST request
   */
  async post<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestInit
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * Make a PATCH request
   */
  async patch<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestInit
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * Make a DELETE request
   */
  async delete<T>(
    endpoint: string,
    body?: unknown,
    options?: RequestInit
  ): Promise<T> {
    return this.request<T>(endpoint, {
      ...options,
      method: "DELETE",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  /**
   * Core request method
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: this.getHeaders(options.headers),
      });

      // Handle successful responses
      if (response.ok) {
        const text = await response.text();
        if (!text) return {} as T;
        return JSON.parse(text) as T;
      }

      // Handle error responses
      const errorMessage = await this.parseErrorResponse(response);
      throw new ApiError(response.status, errorMessage);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      if (error instanceof TypeError) {
        throw new ApiError(0, `Network error: ${error.message}`);
      }

      throw new ApiError(500, "An unexpected error occurred");
    }
  }

  /**
   * Set base URL (useful for testing or dynamic configuration)
   */
  setBaseUrl(url: string): void {
    this.baseUrl = url;
  }

  /**
   * Get current base URL
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }
}

export const apiClient = new ApiClient();

export { ApiError, type ApiResponse } from "@/types/api";
