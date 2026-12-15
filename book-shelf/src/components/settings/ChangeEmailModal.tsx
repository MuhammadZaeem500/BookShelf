"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { ChangeEmailModalProps } from "@/types";

export default function ChangeEmailModal({
  isOpen,
  currentEmail,
  onClose,
  onSave,
}: ChangeEmailModalProps) {
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newEmail) {
      onSave(newEmail);
      setNewEmail("");
      setPassword("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="liquid-glass w-full max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85dvh] overflow-y-auto bg-surface border border-line rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl   text-ink">
            Change Email Address
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-soft hover:text-ink transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-ink-soft">
          Current email: <span className="font-semibold text-ink">{currentEmail}</span>
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="change-email-new" className="block text-xs   text-ink">
              New Email Address
            </label>
            <input id="change-email-new"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="newemail@example.com"
              className="w-full px-4 py-2.5 rounded-xl bg-subtle border border-line text-xs text-ink focus:outline-none focus:border-accent"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="change-email-current-password" className="block text-xs   text-ink">
              Current Password
            </label>
            <input id="change-email-current-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl bg-subtle border border-line text-xs text-ink focus:outline-none focus:border-accent"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-ink-soft hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-accent hover:bg-accent-hover text-on-accent font-semibold text-xs rounded-xl transition-colors"
            >
              Save Email
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
