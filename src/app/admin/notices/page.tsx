"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface NoticeRow {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  isPublic: boolean;
  showInTicker: boolean;
  publishAt: string;
  expiryAt: string | null;
}

export default function AdminNoticesPage() {
  const { toast } = useToast();
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "general",
    priority: "important",
    status: "published",
    isPublic: true,
    showInTicker: true,
    expiryAt: "",
    targetRole: "all",
  });

  const load = async () => {
    const res = await fetch("/api/admin/notices");
    const data = await res.json();
    setNotices(data.notices || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Notice Created" });
    setOpen(false);
    setForm({ ...form, title: "", description: "" });
    load();
  };

  const toggleStatus = async (n: NoticeRow) => {
    await fetch(`/api/admin/notices/${n.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: n.status === "published" ? "draft" : "published",
      }),
    });
    toast({ title: "Notice status updated" });
    load();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/notices/${id}`, { method: "DELETE" });
    toast({ title: "Notice Deleted" });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Notices &amp; Announcements</h2>
          <p className="text-xs text-slate-500">
            Publish homepage tickers, circulars, exam timetables &amp; auto-expiring announcements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" /> Create Notice
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {notices.map((n) => (
          <div key={n.id} className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[#0A1E46] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#FACC15]">
                  {n.priority}
                </span>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                  {n.category}
                </span>
                {n.isPublic && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    Public Website
                  </span>
                )}
                {n.showInTicker && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                    Ticker
                  </span>
                )}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => toggleStatus(n)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                    n.status === "published"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {n.status}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  className="rounded-lg p-1 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <h3 className="text-sm font-extrabold text-[#0A1E46]">{n.title}</h3>
            <p className="text-xs text-slate-600">{n.description}</p>
            <div className="pt-2 border-t border-slate-100 flex justify-between text-[11px] text-slate-400">
              <span>Published: {formatDate(n.publishAt)}</span>
              <span>Expires: {n.expiryAt ? formatDate(n.expiryAt) : "Never"}</span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Publish New Notice">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="font-bold block mb-1">Notice Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="font-bold block mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="admission">Admission</option>
                <option value="batch">Batch</option>
                <option value="exam">Exam</option>
                <option value="ptm">PTM</option>
                <option value="holiday">Holiday</option>
                <option value="fee">Fee</option>
                <option value="general">General</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Expiry Date</label>
              <input
                type="date"
                value={form.expiryAt}
                onChange={(e) => setForm({ ...form, expiryAt: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-1">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.isPublic}
                onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
              />
              Show on Public Website
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.showInTicker}
                onChange={(e) => setForm({ ...form, showInTicker: e.target.checked })}
              />
              Pin to Homepage Ticker
            </label>
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Publish Notice
          </button>
        </form>
      </Modal>
    </div>
  );
}
