import React from "react";

export function StatCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-100 bg-white p-5">
      <div className="h-3 w-24 rounded bg-slate-200" />
      <div className="mt-3 h-7 w-16 rounded bg-slate-200" />
      <div className="mt-2 h-2.5 w-32 rounded bg-slate-100" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3 rounded-2xl border border-slate-100 bg-white p-5">
      <div className="h-8 w-64 rounded-lg bg-slate-100" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-11 w-full rounded-lg bg-slate-100/80" />
      ))}
    </div>
  );
}
