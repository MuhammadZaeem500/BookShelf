/**
 * Settings Service
 * Handles all user settings API calls
 */

import { apiClient } from "./apiClient";
import type { User } from "@/src/types";

interface PrivacySettings {
  publicProfile: boolean;
  whoCanFollow: string;
  readingActivity: boolean;
  reviewsVisible: boolean;
}

interface NotificationSettings {
  newFollowers: boolean;
  friendActivity: boolean;
  bookRecommendations: boolean;
  reviewLikesComments: boolean;
  emailNotifications: boolean;
}

interface ReadingPreferences {
  defaultStatus: string;
  preferredGenres: string[];
  annualGoal: number;
}

class SettingsService {
  /**
   * Get privacy settings
   */
  async getPrivacySettings(): Promise<PrivacySettings> {
    if (!apiClient.hasAuthToken()) {
      return { publicProfile: true, whoCanFollow: "Anyone", readingActivity: false, reviewsVisible: true };
    }
    try {
      return await apiClient.get<PrivacySettings>("/users/me/settings/privacy");
    } catch (error) {
      // Return default if endpoint doesn't exist
      return {
        publicProfile: true,
        whoCanFollow: "Anyone",
        readingActivity: false,
        reviewsVisible: true,
      };
    }
  }

  /**
   * Update privacy settings
   */
  async updatePrivacySettings(
    settings: Partial<PrivacySettings>
  ): Promise<PrivacySettings> {
    if (!apiClient.hasAuthToken()) throw new Error("You must be signed in.");
    return apiClient.patch<PrivacySettings>("/users/me/settings/privacy", settings);
  }

  /**
   * Get notification settings
   */
  async getNotificationSettings(): Promise<NotificationSettings> {
    if (!apiClient.hasAuthToken()) {
      return {
        newFollowers: true,
        friendActivity: true,
        bookRecommendations: true,
        reviewLikesComments: true,
        emailNotifications: false,
      };
    }
    try {
      return await apiClient.get<NotificationSettings>(
        "/users/me/settings/notifications"
      );
    } catch (error) {
      // Return default if endpoint doesn't exist
      return {
        newFollowers: true,
        friendActivity: true,
        bookRecommendations: true,
        reviewLikesComments: true,
        emailNotifications: false,
      };
    }
  }

  /**
   * Update notification settings
   */
  async updateNotificationSettings(
    settings: Partial<NotificationSettings>
  ): Promise<NotificationSettings> {
    if (!apiClient.hasAuthToken()) {
      throw new Error("You must be signed in to update notification settings.");
    }
    return apiClient.patch<NotificationSettings>(
      "/users/me/settings/notifications",
      settings
    );
  }

  /**
   * Get reading preferences
   */
  async getReadingPreferences(): Promise<ReadingPreferences> {
    if (!apiClient.hasAuthToken()) {
      return { defaultStatus: "Currently Reading", preferredGenres: ["Literary Fiction", "Sci-Fi", "Historical"], annualGoal: 60 };
    }
    try {
      const data = await apiClient.get<ReadingPreferences>(
        "/users/me/settings/reading-preferences"
      );
      const aliases: Record<string, string> = {
        "Currently Reading": "READING",
        CURRENTLY_READING: "READING",
        "Want to Read": "WANT_TO_READ",
        Finished: "READ",
      };
      return { ...data, defaultStatus: aliases[data.defaultStatus] ?? data.defaultStatus };
    } catch (error) {
      // Return default if endpoint doesn't exist
      return {
        defaultStatus: "Currently Reading",
        preferredGenres: ["Literary Fiction", "Sci-Fi", "Historical"],
        annualGoal: 60,
      };
    }
  }

  /**
   * Update reading preferences
   */
  async updateReadingPreferences(
    preferences: Partial<ReadingPreferences>
  ): Promise<ReadingPreferences> {
    if (!apiClient.hasAuthToken()) throw new Error("You must be signed in.");
    return apiClient.patch<ReadingPreferences>(
      "/users/me/settings/reading-preferences",
      preferences
    );
  }

  async getAppearanceSettings(): Promise<{ theme: string }> {
    return apiClient.get<{ theme: string }>("/users/me/settings/appearance");
  }

  async updateAppearanceSettings(theme: string): Promise<{ theme: string }> {
    return apiClient.patch<{ theme: string }>("/users/me/settings/appearance", {
      theme,
    });
  }

  /**
   * Update user profile information
   */
  async updateProfile(data: {
    firstName?: string;
    lastName?: string;
    username?: string;
    bio?: string;
    email?: string;
  }): Promise<User> {
    return apiClient.patch("/users/me", {
      body: JSON.stringify(data),
    });
  }

  /**
   * Change password
   */
  async changePassword(
    currentPassword: string,
    newPassword: string
  ): Promise<{ message: string }> {
    return apiClient.post("/auth/change-password", { currentPassword, newPassword });
  }

  /**
   * Sign out from all devices
   */
  async signOut(): Promise<void> {
    try {
      await apiClient.post("/auth/sign-out", {
        body: JSON.stringify({}),
      });
    } catch (error) {
      // Handle sign out even if API call fails
      console.log("Sign out attempted");
    }
  }

  /**
   * Delete account
   */
  async deleteAccount(password: string): Promise<void> {
    return apiClient.delete("/auth/account", {
      body: JSON.stringify({ password }),
    });
  }
}

export const settingsService = new SettingsService();

// Re-export types
export type { PrivacySettings, NotificationSettings, ReadingPreferences };
