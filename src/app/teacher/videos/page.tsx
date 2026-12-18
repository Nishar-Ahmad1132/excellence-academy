"use client";

import React, { useEffect, useState } from "react";
import { Plus, Upload } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface VideoItem {
  id: string;
  title: string;
  className: string;
  subjectName: string;
  visibility: string;
  approvalStatus: string;
  isPublished: boolean;
}

export default function TeacherVideosPage() {
  const { toast } = useToast();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    videoUrl: "",
    classId: "",
    subjectId: "",
    visibility: "public",
    videoSource: "external",
  });

  const load = async () => {
    const res = await fetch("/api/teacher/portal");
    const d = await res.json();
    setVideos(d.videos || []);
    setClasses(d.classes || []);
    setSubjects(d.subjects || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "videos");
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const d = await res.json();
      if (res.ok) {
        setForm((f) => ({ ...f, videoUrl: d.url, videoSource: "upload" }));
        toast({ title: "Video uploaded" });
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast({
        title: "Video Submitted for Admin Approval",
        description: "Once approved by Istekhar Sir, it will publish automatically.",
      });
      setOpen(false);
      setForm({ ...form, title: "", description: "", videoUrl: "" });
      load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Upload Educational Videos</h2>
          <p className="text-xs text-slate-500">
            Videos uploaded by teachers go through admin approval before appearing publicly or to students.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" /> Upload Video
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {videos.map((v) => (
          <div key={v.id} className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm space-y-2 text-xs">
            <div className="flex justify-between">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  v.approvalStatus === "approved"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {v.approvalStatus}
              </span>
              <span className="text-slate-400">{v.visibility}</span>
            </div>
            <h3 className="font-extrabold text-[#0A1E46] text-sm">{v.title}</h3>
            <p className="text-slate-500">
              {v.className} • {v.subjectName}
            </p>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Educational Video">
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <input
            required
            placeholder="Lecture Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              required
              placeholder="Video URL or upload file"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2"
            />
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 font-bold text-[#1D4ED8]">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "..." : "Upload"}
              <input
                type="file"
                accept="video/mp4,video/webm"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">Subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={form.visibility}
              onChange={(e) => setForm({ ...form, visibility: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="public">Public</option>
              <option value="students_only">Students Only</option>
            </select>
          </div>
          <textarea
            rows={2}
            placeholder="Lesson description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Submit Video for Approval
          </button>
        </form>
      </Modal>
    </div>
  );
}
