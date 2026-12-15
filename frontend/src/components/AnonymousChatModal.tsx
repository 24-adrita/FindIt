"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Send,
  ShieldCheck,
  Lock,
  Sparkles,
  RefreshCw,
  MessageSquare,
  AlertCircle,
  Building2,
  FileBadge,
} from "lucide-react";
import {
  fetchClaimMessages,
  sendClaimMessage,
  ChatMessageItem,
} from "../services/api";

interface AnonymousChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  claimId: string;
  itemTitle: string;
  token: string;
  currentUserRole?: "admin" | "claimant" | "finder" | string;
}

export default function AnonymousChatModal({
  isOpen,
  onClose,
  claimId,
  itemTitle,
  token,
}: AnonymousChatModalProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadMessages = useCallback(async () => {
    if (!claimId || !token) return;
    try {
      const data = await fetchClaimMessages(claimId, token);
      setMessages(data);
    } catch (err: unknown) {
      console.warn("Error refreshing chat:", err);
    }
  }, [claimId, token]);

  useEffect(() => {
    if (!isOpen || !claimId || !token) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setIsLoading(true);
      setError(null);
      loadMessages()
        .catch((err) => {
          if (active) {
            setError(err instanceof Error ? err.message : "Failed to load channel messages.");
          }
        })
        .finally(() => {
          if (active) {
            setIsLoading(false);
            setTimeout(scrollToBottom, 150);
          }
        });
    });
    return () => {
      active = false;
    };
  }, [isOpen, claimId, token, loadMessages]);

  useEffect(() => {
    if (!isOpen || !claimId || !token) return;
    const interval = setInterval(() => {
      loadMessages().then(() => scrollToBottom());
    }, 4000);
    return () => clearInterval(interval);
  }, [isOpen, claimId, token, loadMessages]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSending || !token) return;

    setIsSending(true);
    setError(null);
    try {
      const newMsg = await sendClaimMessage(claimId, trimmed, token);
      setMessages((prev) => [...prev, newMsg]);
      setInputText("");
      setTimeout(scrollToBottom, 100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not deliver message.");
    } finally {
      setIsSending(false);
    }
  };

  const applyQuickChip = (text: string) => {
    setInputText((prev) => (prev ? `${prev} ${text}` : text));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#161B18] border border-[#252E27] rounded-2xl flex flex-col overflow-hidden max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#252E27] bg-[#121614] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#45B58A]/12 border border-[#45B58A]/25 flex items-center justify-center text-[#45B58A] shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-sm sm:text-base font-semibold text-[#F3F4EF] truncate">
                  Handover Channel
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#45B58A] shrink-0">
                  <Lock className="w-3 h-3" />
                  Anonymous
                </span>
              </div>
              <p className="text-xs text-[#9AA49C] truncate mt-0.5">
                Item: <span className="text-[#F3F4EF] font-medium">{itemTitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => loadMessages()}
              title="Refresh messages"
              className="p-2 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
              aria-label="Refresh messages"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#45B58A]" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Privacy Banner */}
        <div className="px-5 py-2.5 bg-[#101311] border-b border-[#252E27] flex items-center gap-2.5 text-xs text-[#9AA49C]">
          <ShieldCheck className="w-4 h-4 text-[#45B58A] shrink-0" />
          <p>
            Phone numbers and personal identities stay private. Coordinate safe pickup at verified Sylhet hubs.
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[260px] sm:min-h-[320px] bg-[#101311]">
          {isLoading && messages.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-xs text-[#9AA49C] gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-[#45B58A]" />
              <span>Loading handover messages...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center p-6 text-xs text-[#9AA49C] gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#161B18] border border-[#252E27] flex items-center justify-center text-[#45B58A] mb-1">
                <Sparkles className="w-4 h-4" />
              </div>
              <p className="text-[#F3F4EF] font-semibold text-sm">No messages yet</p>
              <p className="max-w-xs text-[#9AA49C]">
                Send a message to coordinate pickup desk location and collection time.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isAdmin = msg.senderRole === "admin";
              const isClaimant = msg.senderRole === "claimant";
              const isFinder = msg.senderRole === "finder";

              return (
                <div
                  key={msg._id}
                  className={`flex flex-col ${isAdmin ? "items-center" : isClaimant ? "items-start" : "items-end"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl p-3.5 space-y-1.5 border ${
                      isAdmin
                        ? "bg-[#161B18] border-[#45B58A]/35 text-[#F3F4EF]"
                        : isClaimant
                        ? "bg-[#161B18] border-[#252E27] text-[#F3F4EF]"
                        : "bg-[#1C231E] border-amber-500/30 text-[#F3F4EF]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 text-[11px]">
                      <div className="flex items-center gap-1.5 font-semibold">
                        {isAdmin && <ShieldCheck className="w-3.5 h-3.5 text-[#45B58A]" />}
                        {isClaimant && <FileBadge className="w-3.5 h-3.5 text-[#45B58A]" />}
                        {isFinder && <Building2 className="w-3.5 h-3.5 text-amber-300" />}
                        <span>{msg.senderAlias}</span>
                      </div>
                      <span className="text-[11px] font-mono text-[#6D7870] tabular-nums">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed text-[#F3F4EF]">
                      {msg.message}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Coordination Replies */}
        <div className="px-4 py-2.5 bg-[#121614] border-t border-[#252E27] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-medium text-[#6D7870] shrink-0 mr-1">
            Quick:
          </span>
          {[
            {
              label: "City Corp Helpdesk",
              text: "Meet at Sylhet City Corporation Helpdesk at 3:00 PM.",
            },
            {
              label: "Bringing ID",
              text: "I will bring my National ID / Photo ID for physical verification.",
            },
            {
              label: "Campus Gate Checkpoint",
              text: "Can we verify at Shahjalal University Surma Gate checkpoint?",
            },
            {
              label: "Handover Confirmed",
              text: "Property verified and handover completed successfully. Thank you!",
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => applyQuickChip(chip.text)}
              className="text-[11px] px-2.5 py-1 rounded-md bg-[#161B18] hover:bg-[#1C231E] text-[#9AA49C] hover:text-[#F3F4EF] border border-[#252E27] hover:border-[#38473C] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="p-3 sm:p-4 bg-[#121614] border-t border-[#252E27] flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type an anonymous handover message..."
            disabled={isSending}
            className="flex-1 bg-[#101311] border border-[#252E27] rounded-lg px-3.5 py-2.5 text-xs sm:text-sm text-[#F3F4EF] placeholder-[#6D7870] focus:outline-none focus:border-[#45B58A] transition-colors disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="px-4 py-2.5 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] disabled:opacity-40 text-[#0D120F] font-semibold text-xs sm:text-sm transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isSending ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="px-4 py-2 bg-rose-950/60 border-t border-rose-500/30 text-rose-300 text-xs flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
