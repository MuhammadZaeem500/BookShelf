"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/src/app/context/AuthContext";
import { fetchApi } from "@/src/app/lib/api";
import { UserProfileData } from "@/src/types";
import ProfileAvatarPicker from "@/src/components/profile/ProfileAvatarPicker";

export default function EditProfilePage() {
  const router = useRouter();
  const { user, token, login } = useAuth();

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    displayName: "",
    username: "",
    bio: "",
    location: "",
    email: "",
  });

  const MAX_BIO_LENGTH = 200;

  useEffect(() => {
    async function loadCurrentProfile() {
      try {
        setFetching(true);

        if (user) {
          setFormData((prev) => ({
            ...prev,
            displayName: user.name || "",
            email: user.email || "",
          }));
        }

        const data = await fetchApi<UserProfileData>("/users/me");

        if (data) {
          setFormData({
            displayName: data.name || user?.name || "",
            username:
              data.username || (data.email ? data.email.split("@")[0] : ""),
            bio: data.bio || "",
            location: data.location || "",
            email: data.email || user?.email || "",
          });
        }
      } catch (err) {
        console.error("Failed to load backend profile data:", err);
      } finally {
        setFetching(false);
      }
    }

    loadCurrentProfile();
  }, [user]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    if (name === "bio" && value.length > MAX_BIO_LENGTH) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const updatedUser = await fetchApi<UserProfileData>("/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: formData.displayName,
          username: formData.username,
          bio: formData.bio,
          location: formData.location,
          email: formData.email,
        }),
      });

      if (token && user) {
        login(token, {
          ...user,
          name: updatedUser?.name || formData.displayName,
          email: updatedUser?.email || formData.email,
        });
      }

      router.push("/profile");
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Failed to update profile. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="w-full max-w-3xl mx-auto p-12 text-center text-sm font-semibold text-muted">
        Loading profile configuration...
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6 text-ink">
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-xl bg-subtle hover:bg-subtle flex items-center justify-center transition-colors text-ink-soft cursor-pointer"
          aria-label="Go back"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
        </button>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          Edit Profile
        </h1>
      </div>

      {error && (
        <div className="p-3 text-xs bg-danger-soft text-danger border border-danger/30 rounded-xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex items-center gap-4 sm:gap-6 shadow-2xs">
          <ProfileAvatarPicker name={formData.displayName || user?.name || "Book Reader"} sizeClassName="h-16 w-16 sm:h-20 sm:w-20" />
          <div className="space-y-1.5 flex-1 min-w-0">
            <h3 className="font-bold text-sm text-ink">Profile photo</h3>
            <p className="text-xs text-muted">PNG, JPG, or WEBP up to 5 MB</p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-bold tracking-wider uppercase text-accent">
            Profile Information
          </h2>
          <div className="bg-surface border border-line rounded-2xl p-4 sm:p-6 space-y-4 shadow-2xs">
            <div className="space-y-1.5">
              <label
                htmlFor="displayName"
                className="block text-xs font-bold text-ink"
              >
                Display name
              </label>
              <input
                type="text"
                id="displayName"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-subtle/60 border border-transparent focus:border-accent focus:bg-canvas text-sm text-ink focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="block text-xs font-bold text-ink"
              >
                Username
              </label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-subtle/60 border border-transparent focus:border-accent focus:bg-canvas text-sm text-ink focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bio"
                className="block text-xs font-bold text-ink"
              >
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                rows={3}
                value={formData.bio}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl bg-subtle/60 border border-transparent focus:border-accent focus:bg-canvas text-sm text-ink focus:outline-none transition-all resize-none"
              />
              <div className="text-right text-[13px] text-muted">
                {formData.bio.length}/{MAX_BIO_LENGTH}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="location"
                className="block text-xs font-bold text-ink"
              >
                Location
              </label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-subtle/60 border border-transparent focus:border-accent focus:bg-canvas text-sm text-ink focus:outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-xs font-bold tracking-wider uppercase text-accent">
            Account
          </h2>
          <div className="bg-surface border border-line rounded-2xl p-4 sm:p-6 space-y-4 shadow-2xs">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-bold text-ink"
              >
                Email address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-subtle/60 border border-transparent focus:border-accent focus:bg-canvas text-sm text-ink focus:outline-none transition-all"
              />
            </div>

            <hr className="border-line my-2" />
            <Link
              href="/auth/change-password"
              className="flex items-center justify-between py-1 text-sm font-semibold text-ink hover:text-accent transition-colors"
            >
              <span>Change Password</span>
              <ChevronRight className="w-4 h-4 text-muted" />
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex-1 py-3 px-6 bg-accent hover:bg-accent-hover text-on-accent font-semibold text-sm rounded-xl transition-colors shadow-xs text-center disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Saving Changes..." : "Save Changes"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 bg-subtle hover:bg-subtle text-ink font-semibold text-sm rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>

        <div className="space-y-3 pt-4">
          <h2 className="text-xs font-bold tracking-wider uppercase text-accent">
            Danger Zone
          </h2>
          <div className="bg-danger-soft border border-danger/30 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h3 className="font-bold text-sm text-ink">
                Delete Account
              </h3>
              <p className="text-xs text-ink-soft">
                Permanently remove your account and all data.
              </p>
            </div>
            <button
              type="button"
              className="px-4 py-2 border border-danger/40 text-danger hover:bg-danger-soft font-semibold text-xs rounded-xl transition-colors shrink-0 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
