"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FBFF] px-4">
      <div className="max-w-md w-full rounded-3xl border border-blue-100 bg-white p-8 text-center shadow-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700 font-extrabold text-xl">
          !
        </div>
        <h2 className="mt-4 text-xl font-extrabold text-[#0A1E46]">
          Temporary Server Connection Issue
        </h2>
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          We couldn&apos;t complete your request right now. Please try reloading or check your database connection settings.
        </p>
        {error?.digest && (
          <p className="mt-2 font-mono text-[10px] text-slate-400">Ref: {error.digest}</p>
        )}
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-[#0A1E46] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
          >
            Try Again
          </button>
          <Link
            href="/login"
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-[#0A1E46]"
          >
            Portal Login
          </Link>
        </div>
      </div>
    </div>
  );
}
