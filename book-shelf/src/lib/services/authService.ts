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
  async register(data: RegisterRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/register", data);
  }

  async verifyEmail(data: VerifyEmailRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/verify-email", data);
  }

  async login(data: LoginRequest): Promise<AuthResponse> {
    return apiClient.post<AuthResponse>("/auth/login", data);
  }

  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/forgot-password", { email });
  }

  async resetPassword(data: ResetPasswordRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/reset-password", data);
  }

  async resendOtp(email: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/resend-otp", { email });
  }

  async changePassword(data: ChangePasswordRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.post("/auth/change-password", data);
  }

  async deleteAccount(data: DeleteAccountRequest): Promise<{ success: boolean; message: string }> {
    return apiClient.delete("/auth/account", data);
  }

  logout(): void {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("access_token");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("jwt");
      localStorage.removeItem("user");
    }
  }

  setToken(token: string): void {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
    }
  }

  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("jwt")
    );
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}

export const authService = new AuthService();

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
