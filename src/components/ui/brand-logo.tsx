import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  dark?: boolean;
  instituteName?: string;
  tagline?: string;
  className?: string;
}

export function BrandLogo({
  compact = false,
  dark = false,
  instituteName = "EXCELLENCE ACADEMY",
  tagline = "The Path to Success",
  className,
}: BrandLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-md ring-2 ring-[#F59E0B]/80 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/logo-seal.svg"
          alt="Excellence Academy Logo"
          className="h-10 w-10 object-contain"
        />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div
            className={cn(
              "text-sm sm:text-base font-extrabold tracking-wide uppercase",
              dark ? "text-white" : "text-[#0A1E46]"
            )}
          >
            {instituteName}
          </div>
          <div
            className={cn(
              "text-[11px] font-semibold italic tracking-wide",
              dark ? "text-[#FACC15]" : "text-[#1D4ED8]"
            )}
          >
            {tagline}
          </div>
        </div>
      )}
    </div>
  );
}
