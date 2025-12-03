"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

// Dynamically import devtools only in browser
const ReactQueryDevtools = dynamic(
  () =>
    import("@tanstack/react-query-devtools").then((mod) => ({
      default: mod.ReactQueryDevtools,
    })),
  {
    ssr: false,
    loading: () => null,
  }
);

export default function ReactQueryDevtoolsWrapper() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Only render in development and after mount (client-side only)
  if (process.env.NODE_ENV !== "development" || !isMounted) {
    return null;
  }

  return <ReactQueryDevtools initialIsOpen={false} />;
}







