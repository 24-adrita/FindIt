"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Printer,
  Download,
  X,
  QrCode as QrCodeIcon,
  MapPin,
  Tag,
} from "lucide-react";

interface QrCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: {
    _id?: string;
    id?: string;
    title: string;
    category?: string;
    primaryColor?: string;
    campusLocation?: string;
    location?: { campusZone?: string; specificLocation?: string };
    dateTime?: string;
    createdAt?: string;
  } | null;
}

export default function QrCodeModal({ isOpen, onClose, item }: QrCodeModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const itemId = item?._id || item?.id || "SYL-ITEM-01";
  const tagCode = `TAG-SYL-${itemId.slice(-6).toUpperCase()}`;
  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/explore?search=${encodeURIComponent(item?.title || "")}`
      : `https://findit.sylhet.gov.bd/items/${itemId}`;

  const locationName =
    item?.location?.campusZone ||
    item?.location?.specificLocation ||
    item?.campusLocation ||
    "Sylhet Municipal Network";

  useEffect(() => {
    if (!isOpen || !item) return;
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      setIsGenerating(true);
      QRCode.toDataURL(
        verifyUrl,
        {
          width: 300,
          margin: 2,
          color: {
            dark: "#0F1411",
            light: "#FFFFFF",
          },
          errorCorrectionLevel: "H",
        },
        (err, url) => {
          if (!active) return;
          setIsGenerating(false);
          if (!err && url) {
            setQrDataUrl(url);
          }
        }
      );
    });

    return () => {
      active = false;
    };
  }, [isOpen, item, verifyUrl]);

  if (!isOpen || !item) return null;

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `findit-tag-${itemId.slice(-6)}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handlePrint = () => {
    setPrintNotice(null);
    let printDialogOpened = false;
    const onBeforePrint = () => {
      printDialogOpened = true;
    };
    window.addEventListener("beforeprint", onBeforePrint, { once: true });
    try {
      window.print();
    } catch {
      // Ignore sandboxed print restriction
    }
    setTimeout(() => {
      window.removeEventListener("beforeprint", onBeforePrint);
      if (!printDialogOpened) {
        handleDownload();
        setPrintNotice("Print dialog is blocked in embedded preview — QR sticker PNG downloaded automatically.");
      }
    }, 200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#161B18] rounded-2xl max-w-md w-full border border-[#252E27] overflow-hidden flex flex-col text-[#F3F4EF]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#252E27] bg-[#121614] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#45B58A]/12 border border-[#45B58A]/25 text-[#45B58A] rounded-lg flex items-center justify-center shrink-0">
              <QrCodeIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-sm sm:text-base font-semibold text-[#F3F4EF]">
                Physical Asset QR Tag
              </h3>
              <p className="text-xs text-[#9AA49C]">
                Intake sticker for recovered property
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] rounded-lg transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Tag Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <div
            id="printable-tag"
            className="bg-white text-slate-900 rounded-xl p-5 border border-dashed border-slate-400 flex flex-col items-center text-center space-y-3"
          >
            <div className="w-full border-b border-slate-200 pb-2 flex items-center justify-between text-xs">
              <div className="font-bold tracking-wider text-slate-900 uppercase text-[11px]">
                FIND<span className="text-emerald-700">IT</span> · SYLHET
              </div>
              <span className="font-mono text-[10px] font-semibold bg-slate-100 px-2 py-0.5 rounded text-slate-700 tabular-nums">
                {tagCode}
              </span>
            </div>

            <div className="bg-white p-2 rounded-lg border border-slate-200">
              {isGenerating ? (
                <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">
                  Generating QR code...
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR for ${item.title}`}
                  className="w-48 h-48 object-contain"
                />
              ) : null}
            </div>

            <div className="w-full text-left space-y-1 pt-2 border-t border-slate-200">
              <div className="font-bold text-sm text-slate-900 line-clamp-1">
                {item.title}
              </div>
              <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                <Tag className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="capitalize font-medium">{item.category || "General"}</span>
                {item.primaryColor && (
                  <span className="text-slate-500">· {item.primaryColor}</span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="truncate">{locationName}</span>
              </div>
            </div>

            <div className="w-full pt-2 border-t border-slate-200 text-[10px] text-slate-500 leading-tight">
              Scan to verify intake record or initiate ownership claim.
            </div>
          </div>

          {printNotice && (
            <div className="p-2.5 rounded-lg bg-[#101311] border border-[#45B58A]/35 text-xs text-[#45B58A]">
              {printNotice}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#252E27] bg-[#121614] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!qrDataUrl}
            className="px-3.5 py-2 rounded-lg border border-[#252E27] bg-[#161B18] hover:border-[#38473C] text-xs font-medium text-[#F3F4EF] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#45B58A]" />
            <span>Save PNG</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#9AA49C] hover:text-[#F3F4EF] hover:bg-[#1C231E] transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!qrDataUrl}
              className="px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0D120F] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Tag</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
