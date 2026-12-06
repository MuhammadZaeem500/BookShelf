"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ProfileAvatarModalProps } from "@/types";
import ProfileAvatarPicker from "@/components/profile/ProfileAvatarPicker";

export default function ProfileAvatarModal({
  isOpen,
  onClose,
  onSignOut,
  onAddAccount,
  userName: propName,
  userEmail: propEmail,
}: ProfileAvatarModalProps) {
  const { user } = useAuth();
  const router = useRouter();

  const name =
    propName || user?.name || user?.email?.split("@")[0] || "Book Reader";
  const email = propEmail || user?.email || "";

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddAccount = () => {
    if (onAddAccount) {
      onAddAccount();
    }
    onClose();
    router.push("/auth/sign-in");
  };

  return (
    <div
      className="sheet-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-scrim/40 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass sheet-panel w-full max-w-[calc(100vw-1.5rem)] max-h-[85dvh] overflow-y-auto rounded-b-none rounded-t-2xl border border-line bg-surface p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-sm sm:rounded-2xl sm:p-6">
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <ProfileAvatarPicker name={name} sizeClassName="h-12 w-12" showActions={false} />
          <div className="min-w-0 flex-1">
            <h3
              id="account-modal-title"
              className="truncate text-base font-semibold text-ink"
            >
              {name}
            </h3>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="space-y-2 pt-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push("/profile/edit");
            }}
            className="btn btn-secondary w-full"
          >
            Upload Profile Picture
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push("/profile");
            }}
            className="btn btn-secondary w-full"
          >
            View Profile
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              router.push("/settings");
            }}
            className="btn btn-secondary w-full"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={handleAddAccount}
            className="btn btn-secondary w-full"
          >
            Add another account
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="btn btn-danger-ghost w-full"
          >
            Sign Out
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn btn-ghost mt-2 w-full"
        >
          Close
        </button>
      </div>
    </div>
  );
}
