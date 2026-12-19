"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Camera, Loader2 } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";

function toOptimizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const maxDimension = 512;
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      URL.revokeObjectURL(objectUrl);
      if (!context) {
        reject(new Error("This image could not be processed."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/webp", 0.82));
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("This image could not be opened."));
    };
    image.src = objectUrl;
  });
}

export default function ProfileAvatarPicker({
  name,
  sizeClassName = "h-16 w-16",
  showActions = true,
}: {
  name: string;
  sizeClassName?: string;
  showActions?: boolean;
}) {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  const saveAvatar = async (avatarUrl: string | null) => {
    if (!user) return;
    const previousAvatar = user.avatarUrl ?? null;
    updateUser({ avatarUrl });
    setBusy(true);
    try {
      const updated = await fetchApi<{ avatarUrl?: string | null }>("/users/me", {
        method: "PATCH",
        body: JSON.stringify({ avatarUrl }),
      });
      if (updated && "avatarUrl" in updated) {
        updateUser({ avatarUrl: updated.avatarUrl ?? null });
      }
      toast.success(avatarUrl ? "Profile picture updated" : "Profile picture removed");
    } catch (error) {
      updateUser({ avatarUrl: previousAvatar });
      toast.error(
        "Could not update profile picture",
        {
          description:
            error instanceof Error ? error.message : "Please try again.",
        },
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Choose a PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    try {
      const dataUrl = await toOptimizedDataUrl(file);
      if (dataUrl.length > 1_900_000) {
        toast.error("That image is too detailed. Please choose a smaller image.");
        return;
      }
      await saveAvatar(dataUrl);
    } catch (error) {
      toast.error(
        "Could not read that image",
        { description: error instanceof Error ? error.message : undefined },
      );
    }
  };

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className={`relative shrink-0 ${sizeClassName}`}>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          aria-label="Upload profile picture"
          title="Upload profile picture"
          className="relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden rounded-full bg-accent text-on-accent font-semibold disabled:opacity-60"
        >
          {user?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt={`${name}'s profile`}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
          <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-subtle text-ink">
            {busy ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Camera className="h-3 w-3" />
            )}
          </span>
        </button>
        <input
          ref={inputRef}
          type="file"
          aria-label="Choose a new profile photo"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={handleFile}
        />
      </div>
      {showActions && (
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="min-h-11 max-w-full cursor-pointer rounded-full border border-line bg-white px-5 py-2.5 text-sm font-medium text-ink shadow-xs transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-surface dark:hover:bg-white/5"
          >
            {user?.avatarUrl ? "Change Profile Picture" : "Upload Profile Picture"}
          </button>
          {user?.avatarUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void saveAvatar(null)}
              className="min-h-11 max-w-full cursor-pointer rounded-full border border-line bg-white px-5 py-2.5 text-sm font-medium text-ink shadow-xs transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-surface dark:hover:bg-white/5"
            >
              Reset to initials
            </button>
          )}
        </div>
      )}
    </div>
  );
}
