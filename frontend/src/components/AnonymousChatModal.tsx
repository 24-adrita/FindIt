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
    const timer = setTimeout(() => {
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
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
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
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2420]/40 backdrop-blur-xs modal-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#FAF8F4] border border-[#DDD7CB] rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh] modal-panel-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#DDD7CB] bg-[#FAF8F4] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#E2F0E4] text-[#0B2B1D] flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 text-[#245B45]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-title text-[16px] font-semibold text-[#1E2420] truncate">
                  Anonymous Handover Channel
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E2F0E4] text-[#0B2B1D]">
                  <Lock className="w-2.5 h-2.5" />
                  Privacy-Protected
                </span>
              </div>
              <p className="text-[12px] text-[#3F4742] truncate mt-0.5">
                Regarding: <span className="text-[#1E2420] font-medium">{itemTitle}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => loadMessages()}
              title="Refresh messages"
              className="w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-[#245B45]" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="w-8 h-8 rounded-full border border-[#DDD7CB] text-[#3F4742] hover:text-[#1E2420] hover:bg-[#ECE8DE] flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Privacy Notice Banner */}
        <div className="px-6 py-2.5 bg-[#E2F0E4]/40 border-b border-[#DDD7CB] flex items-center gap-2 text-[12px] text-[#0B2B1D]">
          <ShieldCheck className="w-4 h-4 text-[#245B45] shrink-0" />
          <p>
            Phone numbers and personal details stay private. Arrange pickup at a safe public spot in Sylhet.
          </p>
        </div>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 min-h-[260px] sm:min-h-[300px] bg-[#F3F0EA]">
          {isLoading && messages.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-[13px] text-[#3F4742] gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-[#245B45]" />
              <span>Connecting to secure handover channel...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center p-6 gap-2">
              <div className="w-10 h-10 rounded-full bg-[#FAF8F4] border border-[#DDD7CB] flex items-center justify-center text-[#245B45]">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="font-title text-[14px] font-semibold text-[#1E2420]">
                No messages exchanged yet
              </p>
              <p className="max-w-xs text-[12px] text-[#3F4742]">
                Start a conversation to agree on a safe meetup spot in Sylhet (such as Zindabazar or Amberkhana).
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
                  className={`flex flex-col ${
                    isAdmin ? "items-center" : isClaimant ? "items-start" : "items-end"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 space-y-1 shadow-xs border ${
                      isAdmin
                        ? "bg-[#E2F0E4] border-[#245B45]/25 text-[#0B2B1D]"
                        : isClaimant
                        ? "bg-[#FAF8F4] border-[#DDD7CB] text-[#1E2420]"
                        : "bg-[#F9EBD2] border-[#B89B63]/40 text-[#3B2804]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px]">
                      <div className="flex items-center gap-1.5 font-semibold">
                        {isAdmin && <ShieldCheck className="w-3 h-3 text-[#245B45]" />}
                        {isClaimant && <FileBadge className="w-3 h-3 text-[#245B45]" />}
                        {isFinder && <Building2 className="w-3 h-3 text-[#996B1D]" />}
                        <span>{msg.senderAlias}</span>
                      </div>
                      <span className="text-[11px] text-[#545D57] tabular-nums">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    <p className="text-[13px] whitespace-pre-wrap leading-relaxed">
                      {msg.message}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Coordination Chips */}
        <div className="px-4 py-2.5 bg-[#FAF8F4] border-t border-[#DDD7CB] flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-medium text-[#3F4742] uppercase tracking-wider shrink-0 mr-1">
            Quick:
          </span>
          <button
            type="button"
            onClick={() => applyQuickChip("Can we meet near Zindabazar Point at 3:00 PM?")}
            className="text-[11px] px-2.5 py-1 rounded-full bg-[#F3F0EA] hover:border-[#245B45] text-[#1E2420] border border-[#DDD7CB] transition shrink-0 cursor-pointer"
          >
            Zindabazar Meetup
          </button>
          <button
            type="button"
            onClick={() => applyQuickChip("I will bring a photo ID for verification.")}
            className="text-[11px] px-2.5 py-1 rounded-full bg-[#F3F0EA] hover:border-[#245B45] text-[#1E2420] border border-[#DDD7CB] transition shrink-0 cursor-pointer"
          >
            Bringing Photo ID
          </button>
          <button
            type="button"
            onClick={() => applyQuickChip("Can we meet near Amberkhana Point?")}
            className="text-[11px] px-2.5 py-1 rounded-full bg-[#F3F0EA] hover:border-[#245B45] text-[#1E2420] border border-[#DDD7CB] transition shrink-0 cursor-pointer"
          >
            Amberkhana Hub
          </button>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-4 bg-[#FAF8F4] border-t border-[#DDD7CB] flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type anonymous message (e.g. handover details)..."
            disabled={isSending}
            className="flex-1 bg-[#F3F0EA] border border-[#DDD7CB] rounded-lg px-3.5 py-2 text-[13px] text-[#1E2420] placeholder:text-[#545D57] focus:outline-none focus:border-[#245B45] focus:ring-2 focus:ring-[#245B45]/15 transition disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="px-4 py-2 rounded-lg bg-[#245B45] hover:bg-[#1E2420] disabled:opacity-40 text-[#F5F2EB] font-medium text-[13px] transition flex items-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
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
          <div className="px-4 py-2 bg-[#FCE2DF] border-t border-[#BA1A1A]/30 text-[#520808] text-[12px] flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#BA1A1A]" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
