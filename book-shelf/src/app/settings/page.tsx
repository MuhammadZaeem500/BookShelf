"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import { useTheme } from "next-themes";

import SettingsSection from "@/components/settings/SettingsSection";
import SettingsRow from "@/components/settings/SettingsRow";
import ToggleSwitch from "@/components/settings/ToggleSwitch";
import SelectDropdown from "@/components/settings/SelectDropdown";
import EditGenresModal from "@/components/settings/EditGenresModal";
import ChangeEmailModal from "@/components/settings/ChangeEmailModal";
import UpdatePasswordModal from "@/components/settings/UpdatePasswordModal";
import { settingsService } from "@/lib/services";
import { useToast } from "@/components/ui/Toast";

const ALL_GENRES = [
  "Literary Fiction",
  "Sci-Fi",
  "Historical",
  "Fantasy",
  "Mystery & Thriller",
  "Romance",
  "Non-Fiction",
  "Biography",
  "Philosophy",
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("account");
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  // Theme support
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    void loadSettings();
  }, []);

  // Load settings from backend
  const loadSettings = async () => {
    try {
      setLoading(true);
      const [privacyData, notifData, readingData] = await Promise.all([
        settingsService.getPrivacySettings(),
        settingsService.getNotificationSettings(),
        settingsService.getReadingPreferences(),
      ]);

      setPrivacy(privacyData);
      setNotifications(notifData);
      const statusAliases: Record<string, string> = {
        "Currently Reading": "READING",
        CURRENTLY_READING: "READING",
        "Want to Read": "WANT_TO_READ",
        "Finished": "READ",
      };
      setDefaultStatus(statusAliases[readingData.defaultStatus] ?? readingData.defaultStatus);
      setSelectedGenres(readingData.preferredGenres);
      setAnnualGoal(readingData.annualGoal.toString());
    } catch (err) {
      console.log("Using default settings", err);
    } finally {
      setLoading(false);
    }
  };

  const [privacy, setPrivacy] = useState({
    publicProfile: true,
    whoCanFollow: "Anyone",
    readingActivity: false,
    reviewsVisible: true,
  });

  const [notifications, setNotifications] = useState({
    newFollowers: true,
    friendActivity: true,
    bookRecommendations: false,
    reviewLikesComments: true,
    emailNotifications: false,
  });

  const [defaultStatus, setDefaultStatus] = useState("READING");
  const [selectedGenres, setSelectedGenres] = useState([
    "Literary Fiction",
    "Sci-Fi",
    "Historical",
  ]);
  const [annualGoal, setAnnualGoal] = useState("60");

  const [isGenreModalOpen, setIsGenreModalOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [tempGenres, setTempGenres] = useState<string[]>([]);

  // Delete Account Modal & Loading States
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeletedSuccess, setIsDeletedSuccess] = useState(false);

  // Handle Privacy Settings Update
  const handlePrivacyChange = async (key: string, value: any) => {
    const previous = privacy;
    const updated = { ...privacy, [key]: value };
    setPrivacy(updated);
    
    try {
      await settingsService.updatePrivacySettings({ [key]: value });
      toast.success("Privacy settings updated");
    } catch (err: any) {
      setPrivacy(previous);
      toast.error("Couldn't update privacy settings", {
        description: err?.message,
      });
    }
  };

  // Handle Notification Settings Update
  const handleNotificationChange = async (key: string, value: any) => {
    const previous = notifications;
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    
    try {
      await settingsService.updateNotificationSettings({ [key]: value });
      toast.success("Notification settings updated");
    } catch (err: any) {
      setNotifications(previous);
      toast.error("Couldn't update notification settings", {
        description: err?.message,
      });
    }
  };

  // Handle Reading Preferences Update
  const handleReadingStatusChange = async (value: string) => {
    const previous = defaultStatus;
    setDefaultStatus(value);
    
    try {
      await settingsService.updateReadingPreferences({ defaultStatus: value });
      toast.success("Default reading status updated");
    } catch (err: any) {
      setDefaultStatus(previous);
      toast.error("Couldn't update the reading status", {
        description: err?.message,
      });
    }
  };

  const handleOpenGenreModal = () => {
    setTempGenres([...selectedGenres]);
    setIsGenreModalOpen(true);
  };

  const handleToggleGenre = (genre: string) => {
    setTempGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSaveGenres = async () => {
    const previous = selectedGenres;
    setSelectedGenres(tempGenres);
    setIsGenreModalOpen(false);
    
    try {
      await settingsService.updateReadingPreferences({
        preferredGenres: tempGenres,
      });
      toast.success("Preferred genres updated");
    } catch (err: any) {
      setSelectedGenres(previous);
      toast.error("Couldn't update your genres", {
        description: err?.message,
      });
    }
  };

  const handleAnnualGoalChange = async (value: string) => {
    const previous = annualGoal;
    setAnnualGoal(value);
    
    try {
      await settingsService.updateReadingPreferences({
        annualGoal: Number.parseInt(value) || 60,
      });
      toast.success("Annual goal updated");
    } catch (err: any) {
      setAnnualGoal(previous);
      toast.error("Couldn't update your annual goal", {
        description: err?.message,
      });
    }
  };

  // Execute DELETE /auth/account Request
  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError("");
    setIsDeleting(true);

    try {
      await settingsService.deleteAccount(deletePassword);

      localStorage.removeItem("access_token");
      localStorage.removeItem("token");
      setIsDeletedSuccess(true);

      setTimeout(() => {
        window.location.href = "/auth/sign-in?deleted=true";
      }, 2000);
    } catch (err: any) {
      setDeleteError(
        err.message || "Failed to delete account. Please try again."
      );
      setIsDeleting(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await settingsService.signOut();
    } catch (err) {
      console.log("Sign out attempt");
    } finally {
      localStorage.removeItem("access_token");
      localStorage.removeItem("token");
      window.location.href = "/auth/sign-in";
    }
  };

  const navItems = [
    { id: "account", label: "Account" },
    { id: "privacy", label: "Privacy" },
    { id: "notifications", label: "Notifications" },
    { id: "appearance", label: "Appearance" },
    { id: "reading", label: "Reading Preferences" },
    { id: "danger", label: "Danger Zone" },
  ];

  return (
    <div className="w-full bg-transparent p-4 sm:p-6 lg:p-8 text-ink dark:text-ink transition-colors">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link
            href="/profile"
            aria-label="Back to profile"
                      className="w-10 h-10 rounded-xl bg-transparent flex items-center justify-center text-ink-soft dark:text-muted hover:bg-subtle transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-serif text-3xl">Settings</h1>
        </div>

        {/* Layout Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Mobile Horizontal Scroll / Desktop Vertical Sidebar */}
          <nav className="md:col-span-4 flex md:flex-col overflow-x-auto md:overflow-visible gap-1.5 pb-2 md:pb-0 scrollbar-none w-full">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`min-h-9 shrink-0 whitespace-nowrap text-left px-3 py-1.5 md:px-4 md:py-3 rounded-xl md:rounded-2xl text-xs md:text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === item.id
                    ? "bg-subtle dark:bg-subtle text-accent border border-accent/20"
                    : "text-ink-soft dark:text-muted hover:bg-subtle/50 dark:hover:bg-subtle/50"
                }`}
              >
                {activeTab === item.id && (
                  <span className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-accent shrink-0" />
                )}
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Main Content Pane */}
          <div className="md:col-span-8">
            {/* Account Tab */}
            {activeTab === "account" && (
              <SettingsSection title="ACCOUNT">
                <SettingsRow title="Password" isLast>
                  <button
                    onClick={() => setIsPasswordModalOpen(true)}
                    className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                  >
                    Update
                  </button>
                </SettingsRow>
              </SettingsSection>
            )}

            {/* Privacy Tab */}
            {activeTab === "privacy" && (
              <SettingsSection title="PRIVACY">
                <SettingsRow
                  title="Public profile"
                  subtitle="Anyone can view your profile"
                >
                  <ToggleSwitch
                    checked={privacy.publicProfile}
                    onChange={(v) => handlePrivacyChange("publicProfile", v)}
                  />
                </SettingsRow>
                <SettingsRow
                  title="Who can follow me"
                  subtitle="Control who can follow your account"
                >
                  <SelectDropdown
                    value={privacy.whoCanFollow}
                    options={["Anyone", "Only Friends", "No One"]}
                    onChange={(v) => handlePrivacyChange("whoCanFollow", v)}
                  />
                </SettingsRow>
                <SettingsRow
                  title="Reading activity"
                  subtitle="Show what you're currently reading"
                >
                  <ToggleSwitch
                    checked={privacy.readingActivity}
                    onChange={(v) => handlePrivacyChange("readingActivity", v)}
                  />
                </SettingsRow>
                <SettingsRow
                  title="Reviews visible"
                  subtitle="Let others see your book reviews"
                  isLast
                >
                  <ToggleSwitch
                    checked={privacy.reviewsVisible}
                    onChange={(v) => handlePrivacyChange("reviewsVisible", v)}
                  />
                </SettingsRow>
              </SettingsSection>
            )}

            {/* Notifications Tab */}
            {activeTab === "notifications" && (
              <SettingsSection title="NOTIFICATIONS">
                <SettingsRow
                  title="New followers"
                  subtitle="When someone follows you"
                >
                  <ToggleSwitch
                    checked={notifications.newFollowers}
                    onChange={(v) => handleNotificationChange("newFollowers", v)}
                  />
                </SettingsRow>
                <SettingsRow
                  title="Friend activity"
                  subtitle="When friends finish or review books"
                >
                  <ToggleSwitch
                    checked={notifications.friendActivity}
                    onChange={(v) => handleNotificationChange("friendActivity", v)}
                  />
                </SettingsRow>
                <SettingsRow
                  title="Book recommendations"
                  subtitle="Personalized picks from Bookshelf"
                >
                  <ToggleSwitch
                    checked={notifications.bookRecommendations}
                    onChange={(v) =>
                      handleNotificationChange("bookRecommendations", v)
                    }
                  />
                </SettingsRow>
                <SettingsRow
                  title="Review likes & comments"
                  subtitle="Engagement on your reviews"
                >
                  <ToggleSwitch
                    checked={notifications.reviewLikesComments}
                    onChange={(v) =>
                      handleNotificationChange("reviewLikesComments", v)
                    }
                  />
                </SettingsRow>
                <SettingsRow
                  title="Email notifications"
                  subtitle="Receive a weekly reading digest"
                  isLast
                >
                  <ToggleSwitch
                    checked={notifications.emailNotifications}
                    onChange={(v) =>
                      handleNotificationChange("emailNotifications", v)
                    }
                  />
                </SettingsRow>
              </SettingsSection>
            )}

            {/* Appearance Tab */}
            {activeTab === "appearance" && (
              <SettingsSection title="APPEARANCE">
                <SettingsRow title="Theme" isLast>
                  {!mounted ? (
                    <div className="bg-transparent p-1 rounded-xl flex gap-1 h-8 w-44 animate-pulse" />
                  ) : (
                    <div className="bg-transparent p-1 rounded-xl flex gap-1 border border-line dark:border-line">
                      {(["light", "dark", "system"] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setTheme(t)}
                          className={`px-3 py-1.5 rounded-lg text-xs capitalize transition-all cursor-pointer font-medium ${
                            theme === t
                              ? "bg-transparent text-ink dark:text-ink shadow-xs liquid-glass-active"
                              : "text-ink-soft dark:text-muted hover:text-ink dark:hover:text-ink"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </SettingsRow>
              </SettingsSection>
            )}

            {/* Reading Preferences Tab */}
            {activeTab === "reading" && (
              <SettingsSection title="READING PREFERENCES">
                <SettingsRow title="Default reading status">
                  <SelectDropdown
                    value={defaultStatus}
                    options={[
                      { value: "READING", label: "Currently Reading" },
                      { value: "WANT_TO_READ", label: "Want to Read" },
                      { value: "READ", label: "Read" },
                    ]}
                    onChange={handleReadingStatusChange}
                  />
                </SettingsRow>
                <SettingsRow
                  title="Preferred genres"
                  subtitle={selectedGenres.join(", ")}
                >
                  <button
                    onClick={handleOpenGenreModal}
                    className="text-xs text-accent hover:underline cursor-pointer"
                  >
                    Edit →
                  </button>
                </SettingsRow>
                <SettingsRow title="Annual reading goal" isLast>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={annualGoal}
                      onChange={(e) => handleAnnualGoalChange(e.target.value)}
                      className="w-16 px-3 py-1.5 text-center bg-transparent border border-line dark:border-line rounded-xl text-xs focus:outline-none"
                    />
                    <span className="text-xs text-ink-soft dark:text-muted">books</span>
                  </div>
                </SettingsRow>
              </SettingsSection>
            )}

            {/* Danger Zone Tab */}
            {activeTab === "danger" && (
              <div className="space-y-6">
                <SettingsSection title="SESSION">
                  <SettingsRow
                    title="Sign out"
                    subtitle="Sign out from all devices"
                    isLast
                  >
                    <button
                      onClick={handleSignOut}
                      className="px-4 py-2 border border-line dark:border-line bg-transparent text-xs font-semibold rounded-xl hover:bg-subtle transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </SettingsRow>
                </SettingsSection>
                <SettingsSection title="DANGER ZONE" isDanger>
                  <SettingsRow
                    title="Delete account"
                    subtitle="Permanently remove all your data"
                    isLast
                  >
                    <button
                      onClick={() => setIsDeleteModalOpen(true)}
                      className="px-4 py-2 border border-danger/40 bg-transparent text-danger text-xs font-semibold rounded-xl hover:bg-danger-soft transition-colors cursor-pointer"
                    >
                      Delete
                    </button>
                  </SettingsRow>
                </SettingsSection>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* --- MODAL DIALOGS --- */}
      <EditGenresModal
        isOpen={isGenreModalOpen}
        allGenres={ALL_GENRES}
        tempGenres={tempGenres}
        onToggleGenre={handleToggleGenre}
        onClose={() => setIsGenreModalOpen(false)}
        onSave={handleSaveGenres}
      />

      <ChangeEmailModal
        isOpen={isEmailModalOpen}
        currentEmail="user@example.com"
        onClose={() => setIsEmailModalOpen(false)}
        onSave={(newEmail) => {
          setIsEmailModalOpen(false);
        }}
      />

      <UpdatePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        onSave={() => setIsPasswordModalOpen(false)}
      />

      {/* --- DELETE ACCOUNT CONFIRMATION MODAL --- */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/40 backdrop-blur-xs p-4">
          <div className="liquid-glass bg-surface dark:bg-surface w-full max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl p-4 sm:p-6 space-y-4 border border-line dark:border-line shadow-xl">
            {isDeletedSuccess ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-accent-sage mx-auto" />
                <h3 className="text-lg font-bold text-ink dark:text-ink">
                  Account Deleted
                </h3>
                <p className="text-xs text-ink-soft dark:text-muted">
                  Your account and all associated data have been permanently
                  removed. Redirecting to sign in...
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-danger">
                    Delete Account
                  </h3>
                  <p className="text-xs text-ink-soft dark:text-muted">
                    This action is permanent and cannot be undone. All your
                    books, reviews, and activities will be permanently deleted.
                  </p>
                </div>

                <form onSubmit={handleDeleteAccount} className="space-y-4">
                  {deleteError && (
                    <div className="p-3 bg-danger-soft dark:bg-danger-soft border border-danger/40 text-danger rounded-xl text-xs font-medium">
                      {deleteError}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="delete-account-password" className="text-xs font-semibold text-ink-soft dark:text-muted">
                      Enter your password to confirm:
                    </label>
                    <input id="delete-account-password"
                      type="password"
                      required
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Your current password"
                      className="w-full px-3.5 py-2.5 bg-canvas dark:bg-subtle border border-line dark:border-line rounded-xl text-sm focus:outline-none focus:border-danger"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => {
                        setIsDeleteModalOpen(false);
                        setDeletePassword("");
                        setDeleteError("");
                      }}
                      className="px-4 py-2 text-xs font-semibold text-ink-soft dark:text-muted hover:bg-canvas dark:hover:bg-subtle rounded-xl transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isDeleting}
                      className="px-4 py-2 bg-danger text-on-danger text-xs font-semibold rounded-xl hover:bg-danger-hover disabled:opacity-50 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      {isDeleting && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      {isDeleting ? "Deleting..." : "Confirm Delete"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
