"use client";

import React from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 flex items-center justify-center min-h-screen p-4 text-center">
        <div className="bg-white p-6 rounded-2xl shadow-xl max-w-md w-full space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Application Error</h2>
          <p className="text-xs text-slate-500">{error.message || "An unexpected error occurred."}</p>
          <button
            onClick={() => reset()}
            className="px-4 py-2 rounded-xl bg-teal-500 text-white font-semibold text-xs shadow hover:bg-teal-400"
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
