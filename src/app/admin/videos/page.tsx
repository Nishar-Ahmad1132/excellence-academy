"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, Trash2, Upload, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface VideoRow {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  className: string;
  subjectName: string;
  teacherName: string;
  visibility: string;
  approvalStatus: string;
  isPublished: boolean;
  viewsCount: number;
}

export default function AdminVideosPage() {
  const { toast } = useToast();
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    videoUrl: "",
    thumbnailUrl: "/images/video-math.svg",
    classId: "",
    subjectId: "",
    visibility: "public",
    videoSource: "external",
  });

  const load = async () => {
    const [vRes, cRes] = await Promise.all([
      fetch("/api/admin/videos"),
      fetch("/api/admin/classes"),
    ]);
    const [vData, cData] = await Promise.all([vRes.json(), cRes.json()]);
    setVideos(vData.videos || []);
    setClasses(cData.classes || []);
    setSubjects(cData.subjects || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "videos");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Upload failed", description: data.error, type: "error" });
        return;
      }
      setForm((f) => ({ ...f, videoUrl: data.url, videoSource: "upload" }));
      toast({ title: "Video File Uploaded" });
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, isPublished: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Video Published" });
    setOpen(false);
    setForm({ ...form, title: "", description: "", videoUrl: "" });
    load();
  };

  const moderate = async (id: string, approvalStatus: string, isPublished: boolean) => {
    await fetch(`/api/admin/videos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approvalStatus, isPublished }),
    });
    toast({ title: `Video ${approvalStatus}` });
    load();
  };

  const remove = async (id: string) => {
    await fetch(`/api/admin/videos/${id}`, { method: "DELETE" });
    toast({ title: "Video Deleted" });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Educational Video Library</h2>
          <p className="text-xs text-slate-500">
            Upload lectures, approve teacher submissions &amp; control public vs. student-only visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" /> Upload / Add Video
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {videos.map((v) => (
          <div key={v.id} className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm flex flex-col justify-between">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={v.thumbnailUrl || "/images/video-math.svg"}
                alt={v.title}
                className="h-40 w-full object-cover bg-[#0A1E46]"
              />
              <div className="p-4 space-y-2">
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold uppercase">
                  <span
                    className={`rounded-full px-2 py-0.5 ${
                      v.approvalStatus === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : v.approvalStatus === "pending"
                        ? "bg-amber-100 text-amber-900"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {v.approvalStatus}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[#1D4ED8]">
                    {v.visibility.replace("_", " ")}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-[#0A1E46] line-clamp-2">{v.title}</h3>
                <p className="text-[11px] text-slate-500">
                  {v.className} • {v.subjectName} • {v.teacherName} ({v.viewsCount} views)
                </p>
              </div>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex gap-1.5">
                {v.approvalStatus !== "approved" && (
                  <button
                    type="button"
                    onClick={() => moderate(v.id, "approved", true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
                  >
                    <Check className="h-3 w-3" /> Approve
                  </button>
                )}
                {v.approvalStatus === "pending" && (
                  <button
                    type="button"
                    onClick={() => moderate(v.id, "rejected", false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-2.5 py-1 font-bold text-red-700"
                  >
                    <X className="h-3 w-3" /> Reject
                  </button>
                )}
                {v.approvalStatus === "approved" && (
                  <button
                    type="button"
                    onClick={() => moderate(v.id, "approved", !v.isPublished)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 font-bold"
                  >
                    {v.isPublished ? "Unpublish" : "Publish"}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => remove(v.id)}
                className="rounded-lg p-1 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Upload Educational Video">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="font-bold block mb-1">Video Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Video File Upload (MP4/WebM) or External URL *</label>
            <div className="flex gap-2">
              <input
                required
                placeholder="https://... or upload a video file"
                value={form.videoUrl}
                onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 font-bold text-[#1D4ED8]">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Uploading..." : "File"}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                />
              </label>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="font-bold block mb-1">Class</label>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Subject</label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Visibility</label>
              <select
                value={form.visibility}
                onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="public">Public (Website + Students)</option>
                <option value="students_only">Students Only (Private)</option>
                <option value="batch_only">Batch Only</option>
              </select>
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Save &amp; Publish Video
          </button>
        </form>
      </Modal>
    </div>
  );
}
