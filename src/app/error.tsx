"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="ne">
      <body className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-foreground">
        <h2 className="text-2xl font-bold mb-4">
          केहि गलत भयो (Something went wrong)
        </h2>
        <button type="button" onClick={() => reset()}>
          पुनः प्रयास गर्नुहोस् (Try again)
        </button>
      </body>
    </html>
  );
}
