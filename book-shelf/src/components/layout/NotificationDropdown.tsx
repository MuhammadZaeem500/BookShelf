"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  BookMarked,
  CheckCircle2,
  Heart,
  MessageSquare,
  ShieldAlert,
  UserPlus,
  Users,
  Bell,
  Check,
  X,
} from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { NotificationDropdownProps, NotificationItem } from "@/src/types";


export default function NotificationDropdown({
  isOpen,
  onClose,
  onUnreadCountChange,
}: NotificationDropdownProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const loadNotifications = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      const data = await fetchApi<NotificationItem[]>("/users/me/notifications");
      if (Array.isArray(data)) {
        setNotifications(data);
        const unread = data.filter((n) => n.unread).length;
        if (onUnreadCountChange) onUnreadCountChange(unread);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, [onUnreadCountChange]);

  // Always poll so the bell badge stays accurate while the dropdown is closed
  useEffect(() => {
    loadNotifications(true);
    const interval = setInterval(() => {
      loadNotifications(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  // Refresh immediately (with spinner) when the dropdown is opened
  useEffect(() => {
    if (isOpen) loadNotifications(false);
  }, [isOpen, loadNotifications]);

  const handleMarkAsRead = async () => {
    try {
      // Instantly clear the list and reset count on the UI so items vanish immediately
      setNotifications([]);
      if (onUnreadCountChange) onUnreadCountChange(0);

      // Call backend endpoint to mark all as read
      await fetchApi("/users/me/notifications/read", {
        method: "PATCH",
      });
    } catch (err) {
      console.error("Failed to mark notifications as read:", err);
      loadNotifications(false);
    }
  };

  if (!isOpen) return null;

  const renderIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "like":
        return <Heart className="w-3.5 h-3.5 text-[#C85A2B]" />;
      case "follow":
        return <UserPlus className="w-3.5 h-3.5 text-[#A65B17]" />;
      case "friend":
        return <Users className="w-3.5 h-3.5 text-[#A65B17]" />;
      case "reading":
        return <BookMarked className="w-3.5 h-3.5 text-[#2F6F9F]" />;
      case "read":
        return <CheckCircle2 className="w-3.5 h-3.5 text-[#3B7D4F]" />;
      case "review":
        return <MessageSquare className="w-3.5 h-3.5 text-[#7A4FA3]" />;
      case "security":
        return <ShieldAlert className="w-3.5 h-3.5 text-[#B3261E]" />;
      default:
        return <Bell className="w-3.5 h-3.5 text-[#524B45]" />;
    }
  };

  const formatTime = (item: NotificationItem) => {
    if (!item.createdAt) return item.time;
    const diff = Math.floor(
      (Date.now() - new Date(item.createdAt).getTime()) / 1000,
    );
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/20 sm:bg-transparent backdrop-blur-[1px] sm:backdrop-blur-none transition-opacity"
        onClick={onClose}
      />

      {/* Dropdown Card */}
      <div className="fixed inset-x-3 top-16 z-50 flex max-h-[80dvh] w-auto flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-105 sm:w-88 sm:shadow-xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-line bg-subtle/50 px-4 py-3">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-ink">Notifications</h4>
            <span className="pill pill-neutral">{unreadCount} new</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleMarkAsRead}
              className="btn btn-ghost btn-sm gap-1 text-xs"
            >
              <Check className="h-3.5 w-3.5" /> Mark read
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-ghost sm:hidden"
              aria-label="Close notifications"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Notifications List */}
        <div className="max-h-80 divide-y divide-line overflow-y-auto sm:max-h-85">
          {loading ? (
            <div
              className="space-y-3 p-4"
              aria-busy="true"
              aria-label="Loading notifications"
            >
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="skeleton h-8 w-8 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-5/6" />
                    <div className="skeleton h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">
              No notifications yet.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-3 p-3.5 transition-colors sm:p-3 ${
                  item.unread ? "bg-subtle/80" : "hover:bg-subtle/40"
                }`}
              >
                <div className="mt-0.5 shrink-0 rounded-lg bg-subtle p-1.5">
                  {renderIcon(item.type)}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm leading-snug text-ink">
                    <span className="font-semibold">{item.user}</span>{" "}
                    {item.action}{" "}
                    {item.target && (
                      <span className="font-serif font-medium text-accent">
                        &quot;{item.target}&quot;
                      </span>
                    )}
                  </p>
                  <span className="meta block">{formatTime(item)}</span>
                </div>
                {item.unread && (
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}``