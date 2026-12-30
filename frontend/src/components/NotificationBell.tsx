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
  const { user, token } = useAuth();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const sessionKey = `${user?._id || ""}|${token || ""}`;
  const sessionKeyRef = useRef(sessionKey);
  const unreadCountRef = useRef(unreadCount);
  useEffect(() => {
    sessionKeyRef.current = sessionKey;
    unreadCountRef.current = unreadCount;
  }, [sessionKey, unreadCount]);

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
      // Audio autoplay policy fallback
    }
  }, []);

  const loadNotifications = useCallback(
    async (showLoadingSpinner = false) => {
      if (!token) return;
      const requestSession = sessionKey;
      if (showLoadingSpinner) setIsLoading(true);

      try {
        const res = await fetchNotifications(token);
        if (sessionKeyRef.current !== requestSession) return;
        const newUnread = res.unreadCount || 0;

        if (newUnread > unreadCountRef.current && unreadCountRef.current > 0) {
          playChime();
        }

        setNotifications(res.data || []);
        setUnreadCount(newUnread);
      } catch (err) {
        console.warn("Failed to fetch notifications:", err);
      } finally {
        if (showLoadingSpinner && sessionKeyRef.current === requestSession) {
          setIsLoading(false);
        }
      }
    },
    [token, sessionKey, playChime]
  );

  useEffect(() => {
    if (!token || !user?._id) return;

    let isMounted = true;
    const activeSession = `${user._id}|${token}`;

    fetchNotifications(token)
      .then((res) => {
        if (isMounted && sessionKeyRef.current === activeSession) {
          setNotifications(res.data || []);
          setUnreadCount(res.unreadCount || 0);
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
            if (isMounted && sessionKeyRef.current === activeSession) {
              const prev = unreadCountRef.current;
              const next = res.unreadCount || 0;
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
  }, [token, user?._id, playChime]);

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
      setUnreadCount((prev) => Math.max(0, prev - 1));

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
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full text-[#3F4742] bg-[#FAF8F4] border border-[#DDD7CB] hover:text-[#1E2420] hover:bg-[#ECE8DE] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B45]"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-[#E2F0E4] text-[#0B2B1D] border border-[#DDD7CB] font-label text-[11px] font-medium tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#FAF8F4] border border-[#DDD7CB] rounded-2xl shadow-lg overflow-hidden z-50 animate-scale-in">
          <div className="px-4 py-3 bg-[#F3F0EA] border-b border-[#DDD7CB] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-title text-[14px] font-semibold text-[#1E2420]">
                Notifications
              </span>
              {unreadCount > 0 ? (
                <span className="font-label text-[12px] font-medium text-[#245B45] tabular-nums">
                  {unreadCount} new
                </span>
              ) : (
                <span className="font-label text-[12px] text-[#545D57]">All caught up</span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={isMarkingAll}
                className="text-[12px] font-medium text-[#245B45] hover:text-[#1E2420] transition flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#DDD7CB]">
            {isLoading ? (
              <div className="py-10 text-center text-[#3F4742]">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#245B45]" />
                <span className="text-[12px]">Checking updates...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="w-10 h-10 bg-[#ECE8DE] border border-[#DDD7CB] rounded-full flex items-center justify-center mx-auto mb-2.5 text-[#245B45]">
                  <Bell className="w-4 h-4" />
                </div>
                <p className="text-[13px] font-semibold text-[#1E2420]">No Alerts Yet</p>
                <p className="text-[12px] text-[#3F4742] mt-1 max-w-[220px] mx-auto leading-relaxed">
                  When matching items are found or claim updates arrive, alerts appear here.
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
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 hover:bg-[#F3F0EA] cursor-pointer ${
                      isUnread ? "bg-[#E2F0E4]/25" : "bg-[#FAF8F4]"
                    }`}
                  >
                    <div className="shrink-0 mt-0.5">
                      {notif.type === "match_alert" ? (
                        <div className="w-8 h-8 rounded-full bg-[#E2F0E4] text-[#245B45] flex items-center justify-center">
                          <Sparkles className="w-4 h-4" />
                        </div>
                      ) : notif.type === "claim_approved" ? (
                        <div className="w-8 h-8 rounded-full bg-[#E2F0E4] text-[#245B45] flex items-center justify-center">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      ) : notif.type === "claim_rejected" ? (
                        <div className="w-8 h-8 rounded-full bg-[#FCE2DF] text-[#BA1A1A] flex items-center justify-center">
                          <XCircle className="w-4 h-4" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#ECE8DE] text-[#3F4742] flex items-center justify-center">
                          <Info className="w-4 h-4" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4
                          className={`text-[13px] truncate ${
                            isUnread ? "font-semibold text-[#1E2420]" : "font-medium text-[#3F4742]"
                          }`}
                        >
                          {notif.title}
                        </h4>
                        <span className="text-[11px] text-[#545D57] shrink-0 tabular-nums">
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>

                      <p className="text-[12px] text-[#3F4742] line-clamp-2 mt-0.5 leading-snug">
                        {notif.message}
                      </p>

                      {notif.matchScore ? (
                        <div className="mt-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D] tabular-nums">
                            <Sparkles className="w-3 h-3" />
                            {notif.matchScore}% Match
                          </span>
                        </div>
                      ) : null}
                    </div>

                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-[#245B45] shrink-0 self-center" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="p-2.5 bg-[#F3F0EA] border-t border-[#DDD7CB] text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push("/explore");
              }}
              className="text-[12px] font-medium text-[#245B45] hover:text-[#1E2420] transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Explore All Live Items in Sylhet</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
