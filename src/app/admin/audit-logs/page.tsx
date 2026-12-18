"use client";

import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface AuditRow {
  id: string;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  detailsJson: Record<string, unknown>;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/audit-logs")
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46] flex items-center gap-2">
          <Shield className="h-5 w-5 text-[#1D4ED8]" /> Security Audit Trail
        </h2>
        <p className="text-xs text-slate-500">
          Immutable activity log for fee updates, attendance changes, account mutations &amp; CMS publishing.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor Role</th>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Details</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-bold text-[#0A1E46]">{l.action}</td>
                <td className="px-4 py-3 uppercase text-[#1D4ED8] font-bold">{l.actorRole || "system"}</td>
                <td className="px-4 py-3">
                  {l.entityType} {l.entityId ? `(${l.entityId.slice(0, 8)}...)` : ""}
                </td>
                <td className="px-4 py-3 font-mono text-[11px] text-slate-500 max-w-xs truncate">
                  {JSON.stringify(l.detailsJson)}
                </td>
                <td className="px-4 py-3 text-slate-500">{formatDate(l.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
