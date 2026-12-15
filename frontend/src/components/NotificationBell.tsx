"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Sparkles,
  CheckCircle2,
  XCircle,
  Info,
  Check,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { NotificationItem } from "../types/item";
import {
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function NotificationBell() {
  const { token } = useAuth();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const prevUnreadRef = useRef(0);

  const playChime = useCallback(() => {
    try {
      const AudioContext =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Ignore autoplay restrictions
    }
  }, []);

  const loadNotifications = useCallback(
    async (showLoadingSpinner = false) => {
      if (!token) return;
      if (showLoadingSpinner) setIsLoading(true);

      try {
        const res = await fetchNotifications(token);
        const newUnread = res.unreadCount || 0;

        if (newUnread > prevUnreadRef.current && prevUnreadRef.current > 0) {
          playChime();
        }
        prevUnreadRef.current = newUnread;

        setNotifications(res.data || []);
        setUnreadCount(newUnread);
      } catch (err) {
        console.warn("Failed to fetch notifications:", err);
      } finally {
        if (showLoadingSpinner) setIsLoading(false);
      }
    },
    [token, playChime]
  );

  const [prevToken, setPrevToken] = useState(token);
  if (token !== prevToken) {
    setPrevToken(token);
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
    }
  }

  useEffect(() => {
    if (!token) {
      prevUnreadRef.current = 0;
      return;
    }

    let isMounted = true;
    fetchNotifications(token)
      .then((res) => {
        if (isMounted) {
          const next = res.unreadCount || 0;
          prevUnreadRef.current = next;
          setNotifications(res.data || []);
          setUnreadCount(next);
        }
      })
      .catch((err) => {
        console.warn("Notification sync notice:", err);
      });

    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
    }

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        fetchNotifications(token)
          .then((res) => {
            if (isMounted) {
              const prev = prevUnreadRef.current;
              const next = res.unreadCount || 0;
              prevUnreadRef.current = next;
              setNotifications(res.data || []);
              setUnreadCount(next);

              if (next > prev && res.data && res.data.length > 0) {
                const latest = res.data[0];
                if (!latest.isRead && "Notification" in window && Notification.permission === "granted") {
                  new Notification(latest.title, {
                    body: latest.message,
                    icon: "/favicon.ico",
                  });
                }
                playChime();
              }
            }
          })
          .catch(() => {});
      }
    }, 10000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [token, playChime]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState && token) {
      loadNotifications(false);
    }
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!token) return;

    if (!notif.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => {
        const next = Math.max(0, prev - 1);
        prevUnreadRef.current = next;
        return next;
      });

      try {
        await markNotificationAsRead(notif._id, token);
      } catch (err) {
        console.warn("Failed to mark notification as read on server:", err);
      }
    }

    setIsOpen(false);

    if (notif.type === "claim_approved" || notif.type === "claim_rejected") {
      router.push("/my-claims");
    } else if (notif.type === "match_alert") {
      router.push("/explore");
    }
  };

  const handleMarkAllRead = async () => {
    if (!token || unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);

    try {
      await markAllNotificationsAsRead(token);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      prevUnreadRef.current = 0;
    } catch (err) {
      console.warn("Failed to mark all notifications as read:", err);
    } finally {
      setIsMarkingAll(false);
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return "";
      const now = new Date();
      const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffSecs < 60) return "Just now";
      if (diffSecs < 3600) return `${Math.floor(diffSecs / 60)}m ago`;
      if (diffSecs < 86400) return `${Math.floor(diffSecs / 3600)}h ago`;
      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label="View notifications"
        aria-expanded={isOpen}
        className="relative p-2 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] border border-transparent hover:border-[#252E27] transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />

        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-[16px] h-[16px] px-1 text-[10px] font-mono font-bold text-[#0D120F] bg-[#45B58A] rounded-full border-2 border-[#101311] tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#161B18] rounded-xl border border-[#252E27] overflow-hidden z-50 animate-fade-in">
          <div className="px-4 py-3 bg-[#121614] border-b border-[#252E27] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#F3F4EF]">Notifications</span>
              <span className="text-[#6D7870]" aria-hidden="true">·</span>
              <span className={`tabular-nums ${unreadCount > 0 ? "text-[#45B58A] font-medium" : "text-[#6D7870]"}`}>
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={isMarkingAll}
                className="text-xs font-medium text-[#45B58A] hover:underline flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#252E27]">
            {isLoading ? (
              <div className="py-10 text-center text-[#9AA49C]">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#45B58A]" />
                <span className="text-xs">Checking updates...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="w-10 h-10 bg-[#101311] text-[#45B58A] rounded-xl border border-[#252E27] flex items-center justify-center mx-auto mb-3">
                  <Bell className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-[#F3F4EF]">No notifications yet</p>
                <p className="text-xs text-[#9AA49C] mt-1 max-w-[230px] mx-auto leading-relaxed">
                  Match alerts and claim updates will appear here automatically.
                </p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isUnread = !notif.isRead;
                return (
                  <button
                    key={notif._id}
                    type="button"
                    onClick={() => handleNotificationClick(notif)}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 hover:bg-[#1C231E] cursor-pointer ${
                      isUnread ? "bg-[#1C231E]/60" : "bg-[#161B18]"
                    }`}
                  >
                    <div className="shrink-0 mt-0.5">
                      {notif.type === "match_alert" ? (
                        <div className="w-8 h-8 rounded-lg bg-[#45B58A]/12 border border-[#45B58A]/25 text-[#45B58A] flex items-center justify-center">
                          <Sparkles className="w-4 h-4" />
                        </div>
                      ) : notif.type === "claim_approved" ? (
                        <div className="w-8 h-8 rounded-lg bg-[#45B58A]/12 border border-[#45B58A]/25 text-[#45B58A] flex items-center justify-center">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ) : notif.type === "claim_rejected" ? (
                        <div className="w-8 h-8 rounded-lg bg-rose-500/12 border border-rose-500/25 text-rose-400 flex items-center justify-center">
                          <XCircle className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-[#101311] border border-[#252E27] text-[#9AA49C] flex items-center justify-center">
                          <Info className="w-4 h-4" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          className={`text-xs truncate ${
                            isUnread ? "font-semibold text-[#F3F4EF]" : "font-medium text-[#9AA49C]"
                          }`}
                        >
                          {notif.title}
                        </h4>
                        <span className="text-[11px] text-[#6D7870] shrink-0 tabular-nums">
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>

                      <p className="text-xs text-[#9AA49C] line-clamp-2 mt-1 leading-snug">
                        {notif.message}
                      </p>

                      {notif.matchScore ? (
                        <div className="mt-1.5">
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#45B58A] tabular-nums">
                            {notif.matchScore}% match found
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="p-2.5 bg-[#121614] border-t border-[#252E27] text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push("/explore");
              }}
              className="text-xs font-medium text-[#9AA49C] hover:text-[#45B58A] transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <span>Explore all items</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
