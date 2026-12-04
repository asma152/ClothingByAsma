"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";

export function StoreImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
  fallback,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className: string;
  fallback: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  return <>
    {src && !failed && <Image src={src} alt={alt} fill sizes={sizes} preload={priority} unoptimized onError={() => setFailed(true)} className={className} />}
    {(!src || failed) && fallback}
  </>;
}
