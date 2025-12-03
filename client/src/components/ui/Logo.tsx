"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "default" | "lg" | "xl";
  showText?: boolean;
  text?: string;
  className?: string;
  alt?: string;
  href?: string;
}

const sizeConfig = {
  sm: { image: 50, text: "text-sm" },
  default: { image: 66, text: "text-base" },
  lg: { image: 82, text: "text-lg" },
  xl: { image: 100, text: "text-xl" },
};

export default function Logo({
  size = "default",
  showText = false,
  text = "BKG STOCK",
  className,
  alt = "BKG Stock Logo",
  href,
}: LogoProps) {
  const config = sizeConfig[size];
  const [imageError, setImageError] = useState(false);

  const logoImage = !imageError ? (
    <Image
      src="/logo1.png"
      alt={alt}
      width={config.image}
      height={config.image}
      className="object-contain"
      onError={() => setImageError(true)}
      unoptimized
    />
  ) : (
    <div
      className={cn(
        "flex items-center justify-center bg-gray-200 rounded font-semibold",
        config.text,
        `w-[${config.image}px] h-[${config.image}px]`
      )}
    >
      BKG
    </div>
  );

  const logoContent = (
    <div className={cn("flex items-center gap-2", className)}>
      {logoImage}
      {showText && <span className={cn("font-semibold", config.text)}>{text}</span>}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex items-center">
        {logoContent}
      </Link>
    );
  }

  return logoContent;
}
