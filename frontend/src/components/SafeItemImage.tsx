"use client";

import React, { useEffect, useRef, useState } from "react";
import { resolveImageUrl } from "../services/api";

interface SafeItemImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallback?: React.ReactNode;
  eager?: boolean;
}

export default function SafeItemImage({
  src,
  alt,
  className = "w-full h-full object-cover",
  containerClassName = "relative w-full h-full",
  fallback = null,
  eager = true,
}: SafeItemImageProps) {
  const resolvedSrc = resolveImageUrl(src);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const isFailed = !resolvedSrc || failedSrc === resolvedSrc;
  const isLoaded = Boolean(resolvedSrc && loadedSrc === resolvedSrc);

  useEffect(() => {
    if (!resolvedSrc) return;
    const img = imgRef.current;
    if (!img) return;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        setLoadedSrc(resolvedSrc);
      } else {
        setFailedSrc(resolvedSrc);
      }
    }
  }, [resolvedSrc]);

  if (isFailed) {
    return (
      <div className={`${containerClassName} flex items-center justify-center`}>
        {fallback}
      </div>
    );
  }

  return (
    <div className={`${containerClassName} relative overflow-hidden`}>
      {!isLoaded && (
        <div className="absolute inset-0 bg-[#F2F1ED] animate-pulse pointer-events-none" />
      )}
      <img
        ref={imgRef}
        src={resolvedSrc}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoadedSrc(resolvedSrc)}
        onError={() => setFailedSrc(resolvedSrc)}
        className={`${className} relative z-1 transition-opacity duration-300 ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
