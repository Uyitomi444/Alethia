"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 40, background: "#0d1210", color: "#fff" }}>
        <h1 style={{ fontSize: 20 }}>Something went wrong</h1>
        <p style={{ color: "#a7ada9", fontSize: 14 }}>
          The error has been reported. Please try again, or contact your administrator if it continues.
        </p>
        <button onClick={reset} style={{ marginTop: 12, padding: "8px 14px", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
