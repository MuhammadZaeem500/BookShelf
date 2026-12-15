"use client";

import { useCallback, useState, useEffect } from "react";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileTabsView from "@/components/profile/ProfileTabsView";
import { useAuth } from "@/context/AuthContext";
import { fetchApi } from "@/lib/api";
import { ProfileHeaderProps, ProfileStats, UserProfile } from "@/types";
import { ConnectionType } from "@/types";
import ConnectionsModal from "@/components/profile/ConnectionsModal";
import { FOLLOWING_UPDATED_EVENT } from "@/lib/events";


export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<ProfileStats>({
    booksRead: 0,
    reading: 0,
    wantToRead: 0,
    reviews: 0,
    friends: 0,
    followers: 0,
    following: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);

  // Friends / Followers / Following modal; null when closed
  const [activeModal, setActiveModal] = useState<ConnectionType | null>(null);
  const closeModal = useCallback(() => setActiveModal(null), []);

  useEffect(() => {
    async function loadProfileAndStats() {
      try {
        setLoading(true);
        const [userData, statsData] = await Promise.all([
          fetchApi<UserProfile>("/users/me"),
          fetchApi<ProfileStats>("/users/me/stats"),
        ]);
        setProfile(userData);
        if (statsData) setStats(statsData);
      } catch (err) {
        console.error("Failed to load profile data:", err);
      } finally {
        setLoading(false);
      }
    }

    void loadProfileAndStats();

    // Unfollowing or accepting a request changes the counts shown in the row
    const refreshStats = () => {
      fetchApi<ProfileStats>("/users/me/stats")
        .then((data) => {
          if (data) setStats(data);
        })
        .catch((err) => console.error("Failed to refresh profile stats:", err));
    };
    window.addEventListener(FOLLOWING_UPDATED_EVENT, refreshStats);
    return () => window.removeEventListener(FOLLOWING_UPDATED_EVENT, refreshStats);
  }, []);

  const openModal = (type: ConnectionType) => setActiveModal(type);

  const displayName = profile?.name || user?.name || "Book Reader";
  const userEmail = profile?.email || user?.email || "";
  const handle = profile?.username
    ? `@${profile.username}`
    : userEmail
    ? `@${userEmail.split("@")[0]}`
    : "@reader font-serif";

  const initials =
    displayName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  const profileData: ProfileHeaderProps = {
    name: displayName,
    handle,
    avatarInitials: initials,
    avatarBg: "var(--avatar-3)",
    bio: profile?.bio || "",
    stats,
  };

  if (loading) {
    return (
      <div className="flex w-full min-h-full items-center justify-center p-12 text-sm text-muted">
        Loading profile data...
      </div>
    );
  }

  return (
    <div className="flex w-full min-h-full">
      <div className="flex-1 p-4 sm:p-6 space-y-8 min-w-0">
        <ProfileHeader {...profileData} onStatClick={openModal} />
        <ProfileTabsView />
      </div>

      {activeModal && (
        <ConnectionsModal initialType={activeModal} onClose={closeModal} />
      )}
    </div>
  );
}
