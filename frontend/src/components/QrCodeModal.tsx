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
import { formatSylhetLocation } from "../types/item";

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

  const itemId = item?._id || item?.id || "SYL-ITEM-01";
  const tagCode = `TAG-SYL-${itemId.slice(-6).toUpperCase()}`;
  const verifyUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/explore?search=${encodeURIComponent(item?.title || "")}`
      : `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/explore?search=${encodeURIComponent(item?.title || "")}`;

  const locationName = formatSylhetLocation(
    item?.location?.campusZone ||
      item?.location?.specificLocation ||
      item?.campusLocation
  );

  useEffect(() => {
    if (!isOpen || !item) return;

    let active = true;
    const timer = setTimeout(() => {
      if (active) setIsGenerating(true);
    }, 0);
    QRCode.toDataURL(
      verifyUrl,
      {
        width: 300,
        margin: 2,
        color: {
          dark: "#202722",
          light: "#FFFFFF",
        },
        errorCorrectionLevel: "H",
      },
      (err, url) => {
        clearTimeout(timer);
        if (!active) return;
        setIsGenerating(false);
        if (!err && url) {
          setQrDataUrl(url);
        }
      }
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, item, verifyUrl]);

  if (!isOpen || !item) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `findit-tag-${itemId.slice(-6)}.png`;
    a.click();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#202722]/40 backdrop-blur-xs modal-backdrop-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-md w-full border border-[#E8E6DF] shadow-xl overflow-hidden flex flex-col text-[#202722] modal-panel-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8E6DF] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-[#E4F5E4] text-[#245B45] rounded-lg flex items-center justify-center">
              <QrCodeIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-headline text-[18px] font-semibold text-[#202722] flex items-center gap-2">
                Item QR Tag
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#E4F5E4] text-[#002115]">
                  Printable
                </span>
              </h3>
              <p className="text-[12px] text-[#58605B]">
                Printable label for recovered items
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full border border-[#E8E6DF] text-[#58605B] hover:text-[#202722] hover:bg-[#F2F1ED] flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable Tag */}
        <div className="p-6 bg-[#F7F6F2]">
          <div
            id="printable-tag"
            className="bg-white text-[#202722] rounded-2xl p-5 border-2 border-dashed border-[#A8B9A9] shadow-xs flex flex-col items-center text-center space-y-3"
          >
            <div className="w-full border-b border-[#E8E6DF] pb-2 flex items-center justify-between text-[12px]">
              <div className="font-semibold tracking-wider text-[#202722] uppercase">
                FIND<span className="text-[#245B45]">IT</span> · SYLHET
              </div>
              <span className="font-mono text-[11px] font-semibold bg-[#F2F1ED] px-2 py-0.5 rounded text-[#202722]">
                {tagCode}
              </span>
            </div>

            <div className="bg-white p-2 rounded-xl border border-[#E8E6DF]">
              {isGenerating ? (
                <div className="w-48 h-48 flex items-center justify-center text-[12px] text-[#747B75]">
                  Generating secure QR code...
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR for ${item.title}`}
                  className="w-48 h-48 object-contain rounded-lg"
                />
              ) : null}
            </div>

            <div className="w-full text-left space-y-1 pt-2 border-t border-[#E8E6DF]">
              <div className="font-headline font-semibold text-[16px] text-[#202722] line-clamp-1">
                {item.title}
              </div>
              <div className="text-[12px] text-[#58605B] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
                <span className="capitalize font-medium">{item.category || "General"}</span>
                {item.primaryColor && (
                  <span className="text-[#747B75]">· {item.primaryColor}</span>
                )}
              </div>
              <div className="text-[12px] text-[#58605B] flex items-center gap-1.5 line-clamp-1">
                <MapPin className="w-3.5 h-3.5 text-[#245B45] shrink-0" />
                <span className="truncate">{locationName}</span>
              </div>
            </div>

            <div className="w-full pt-2 border-t border-[#E8E6DF] text-[11px] text-[#747B75] leading-tight">
              Scan with your phone camera to view item details or submit a claim.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E8E6DF] bg-white flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!qrDataUrl}
            className="px-3.5 py-2 rounded-lg border border-[#E8E6DF] bg-white hover:bg-[#F2F1ED] text-[12px] font-medium text-[#202722] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#245B45]" />
            <span>Download PNG</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-[12px] font-medium text-[#58605B] hover:text-[#202722] hover:bg-[#F2F1ED] transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!qrDataUrl}
              className="px-4 py-2 rounded-lg bg-[#245B45] hover:bg-[#202722] text-white text-[12px] font-medium transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Slip</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
