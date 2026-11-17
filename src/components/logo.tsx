"use client";
import React from "react";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

export function Logo({
  size = 28,
  showWordmark = false,
  className,
  wordmarkClassName,
}: LogoProps) {
  const gradientId = React.useId();

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div className="relative shrink-0 flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-transform duration-300 hover:scale-105"
          aria-hidden="true"
        >
          <defs>
            {/* Prismatic Dispersion Gradients: Cyan/Blue -> Violet/Magenta -> Coral */}
            <linearGradient id={`${gradientId}-left`} x1="18" y1="3" x2="4" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00F5D4" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>

            <linearGradient id={`${gradientId}-right`} x1="18" y1="3" x2="32" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>

            <linearGradient id={`${gradientId}-bottom`} x1="6" y1="30" x2="30" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="50%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#FF5722" />
            </linearGradient>

            {/* Specular glass reflection along apex ridge */}
            <linearGradient id={`${gradientId}-sheen`} x1="18" y1="3" x2="10" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Left Prismatic Facet (Perception / Blue-Cyan Spectrum) */}
          <path
            d="M17.4 4.5C17.0 4.1 16.4 4.1 16.0 4.7L4.6 26.2C4.1 27.0 4.5 28.0 5.4 28.3L17.4 20.6V4.5Z"
            fill={`url(#${gradientId}-left)`}
          />

          {/* Right Prismatic Facet (Expression / Violet-Magenta Spectrum) */}
          <path
            d="M18.6 4.5C19.0 4.1 19.6 4.1 20.0 4.7L31.4 26.2C31.9 27.0 31.5 28.0 30.6 28.3L18.6 20.6V4.5Z"
            fill={`url(#${gradientId}-right)`}
          />

          {/* Bottom Prismatic Base Facet (Cognition / Coral Spectrum) */}
          <path
            d="M6.2 29.5C5.2 29.5 4.6 28.7 5.1 27.8L18 21.2L30.9 27.8C31.4 28.7 30.8 29.5 29.8 29.5H6.2Z"
            fill={`url(#${gradientId}-bottom)`}
          />

          {/* Internal Refraction Lens / Floating Core */}
          <path
            d="M18 12.2L12.5 23H23.5L18 12.2Z"
            fill="#FFFFFF"
            fillOpacity="0.18"
          />

          {/* Optical Glass Highlight Ridge */}
          <path
            d="M17.5 5.5L6.5 25.5"
            stroke={`url(#${gradientId}-sheen)`}
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Apex Refraction Star Glint */}
          <circle cx="18" cy="4.5" r="1.2" fill="#FFFFFF" fillOpacity="0.95" />
        </svg>
      </div>

      {showWordmark && (
        <div className={cn("flex flex-col leading-tight", wordmarkClassName)}>
          <div className="flex items-center gap-1.5">
            <span className="font-bold tracking-tight text-foreground text-[16px]">Prism</span>
            <span className="bg-gradient-to-r from-[#4E82EE] via-[#7A52EB] to-[#FF6584] text-white text-[10px] font-bold tracking-wider px-1.5 py-0.5 rounded-[6px] shadow-sm uppercase">
              AI
            </span>
          </div>
          <span className="text-[10px] tracking-wider text-muted-foreground font-medium uppercase mt-0.5">
            See • Speak • Think
          </span>
        </div>
      )}
    </div>
  );
}
