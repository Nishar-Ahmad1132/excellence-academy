"use client";

import React from "react";

export interface ChartPoint {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

export function BarChartCard({
  title,
  subtitle,
  data,
  valuePrefix = "",
  valueSuffix = "",
  barColor = "#1D4ED8",
}: {
  title: string;
  subtitle?: string;
  data: ChartPoint[];
  valuePrefix?: string;
  valueSuffix?: string;
  barColor?: string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h3 className="text-sm font-bold text-[#0A1E46]">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {data.length === 0 ? (
        <div className="flex h-44 items-center justify-center text-xs text-slate-400">
          No records available yet
        </div>
      ) : (
        <div className="flex h-48 items-end gap-2 sm:gap-3 pt-6">
          {data.map((item) => {
            const pct = Math.max(6, Math.round((item.value / maxVal) * 100));
            return (
              <div
                key={item.label}
                className="group relative flex flex-1 flex-col items-center justify-end h-full"
              >
                <div className="mb-1.5 text-[10px] font-bold text-[#0A1E46] opacity-80 group-hover:opacity-100">
                  {valuePrefix}
                  {item.value.toLocaleString("en-IN")}
                  {valueSuffix}
                </div>
                <div className="w-full max-w-[44px] flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-lg transition-all duration-500 group-hover:opacity-90"
                    style={{
                      height: `${pct}%`,
                      background: item.color || barColor,
                    }}
                  />
                </div>
                <div className="mt-2 w-full truncate text-center text-[10px] font-semibold text-slate-500">
                  {item.label}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DonutBreakdownCard({
  title,
  subtitle,
  segments,
}: {
  title: string;
  subtitle?: string;
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  let cumulative = 0;
  const stops =
    total > 0
      ? segments
          .map((seg) => {
            const start = (cumulative / total) * 100;
            cumulative += seg.value;
            const end = (cumulative / total) * 100;
            return `${seg.color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
          })
          .join(", ")
      : "#E2E8F0 0% 100%";

  return (
    <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-[#0A1E46]">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div
          className="relative h-36 w-36 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${stops})` }}
        >
          <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white shadow-inner">
            <span className="text-xl font-extrabold text-[#0A1E46]">{total}</span>
            <span className="text-[10px] font-semibold text-slate-400 uppercase">Total</span>
          </div>
        </div>
        <div className="flex-1 w-full space-y-2.5">
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
            return (
              <div key={seg.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-semibold text-slate-700">{seg.label}</span>
                </div>
                <span className="font-bold text-[#0A1E46]">
                  {seg.value} <span className="text-slate-400 font-medium">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
