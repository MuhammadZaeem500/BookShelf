/**
 * Authentication Service
 * Handles all auth-related API calls
 */

import { apiClient } from "./apiClient";
import {
  type RegisterRequest,
  type LoginRequest,
  type AuthResponse,
  type VerifyEmailRequest,
  type ForgotPasswordRequest,
  type ResetPasswordRequest,
  type ResendOtpRequest,
  type ChangePasswordRequest,
  type DeleteAccountRequest,
} from "@/types/auth";

class AuthService {
  /**
   * Register a new user
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/register", data);
  }

  /**
   * Verify email with OTP code
   */
  async verifyEmail(data: VerifyEmailRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/verify-email", data);
  }

  /**
   * Login user
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/login", data);
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/forgot-password", { email });
  }

  /**
   * Reset password with token
   */
  async resetPassword(data: ResetPasswordRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/reset-password", data);
  }

  /**
   * Resend OTP
   */
  async resendOtp(email: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/resend-otp", { email });
  }

  /**
   * Change password (authenticated)
   */
  async changePassword(data: ChangePasswordRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/change-password", data);
  }

  /**
   * Delete account (authenticated)
   */
  async deleteAccount(data: DeleteAccountRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.delete("/auth/account", data);
  }

  /**
   * Logout (clear local storage)
   */
  logout(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("access_token");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("jwt");
      localStorage.removeItem("user");
    }
  }

  /**
   * Save token to localStorage
   */
  setToken(token: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
    }
  }

  /**
   * Get stored token
   */
  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("jwt")
    );
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

export const authService = new AuthService();

// Re-export types
export type {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ResendOtpRequest,
  ChangePasswordRequest,
  DeleteAccountRequest,
} from "@/types/auth";
