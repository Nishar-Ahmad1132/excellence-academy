"use client";

import React, { useEffect, useState } from "react";
import { Play, Send } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface VideoItem {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  subjectName: string;
  teacherName: string;
  visibility: string;
}

interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  type: string;
  subjectName: string;
  teacherName: string;
  dueDate: string | null;
  maxMarks: number | null;
  submission: { content: string | null; status: string; marksObtained: string | null; feedback: string | null } | null;
}

export default function StudentLearningPage() {
  const { toast } = useToast();
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [submittingFor, setSubmittingFor] = useState<AssignmentItem | null>(null);
  const [answer, setAnswer] = useState("");

  const load = async () => {
    const res = await fetch("/api/student/portal");
    const d = await res.json();
    setVideos(d.videos || []);
    setAssignments(d.assignments || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const submitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submittingFor) return;
    const res = await fetch("/api/student/portal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId: submittingFor.id, content: answer }),
    });
    if (res.ok) {
      toast({ title: "Homework Submitted!" });
      setSubmittingFor(null);
      setAnswer("");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">Learning Hub — Videos &amp; Homework</h2>
        <p className="text-xs text-slate-500">
          Access class-specific recorded lectures (including private student videos) and submit homework.
        </p>
      </div>

      {/* Study Videos */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-[#0A1E46]">Educational Video Lectures</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveVideo(v)}
              className="group overflow-hidden rounded-2xl border border-blue-100 bg-[#F8FBFF] text-left transition hover:shadow-md"
            >
              <span className="relative block aspect-video bg-[#0A1E46]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={v.thumbnailUrl || "/images/video-math.svg"}
                  alt={v.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <Play className="h-10 w-10 rounded-full bg-[#F59E0B] p-2.5 text-[#0A1E46] fill-current" />
                </span>
                {v.visibility !== "public" && (
                  <span className="absolute top-2 left-2 rounded-md bg-[#0A1E46] px-2 py-0.5 text-[10px] font-bold text-[#FACC15]">
                    Students Only
                  </span>
                )}
              </span>
              <span className="block p-4 text-xs">
                <span className="block font-bold text-[#1D4ED8]">{v.subjectName}</span>
                <span className="mt-1 block font-extrabold text-[#0A1E46] line-clamp-2">{v.title}</span>
                <span className="mt-1 block text-slate-500">{v.teacherName}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Homework & Assignments */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-[#0A1E46]">Homework, Assignments &amp; Study Materials</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {assignments.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                  {a.subjectName} • {a.type}
                </span>
                <span className="text-slate-400">Due: {formatDate(a.dueDate)}</span>
              </div>
              <h4 className="text-sm font-extrabold text-[#0A1E46]">{a.title}</h4>
              <p className="text-slate-600">{a.description}</p>
              {a.submission ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900">
                  <div className="font-bold uppercase text-[10px]">
                    Status: {a.submission.status}{" "}
                    {a.submission.marksObtained ? `• Marks: ${a.submission.marksObtained}/${a.maxMarks}` : ""}
                  </div>
                  {a.submission.feedback && <p className="mt-1">Feedback: {a.submission.feedback}</p>}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSubmittingFor(a);
                    setAnswer("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-3.5 py-2 font-bold text-white"
                >
                  <Send className="h-3.5 w-3.5 text-[#FACC15]" /> Submit Homework
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <Modal
        open={Boolean(activeVideo)}
        onClose={() => setActiveVideo(null)}
        title={activeVideo?.title || "Lecture"}
        maxWidth="2xl"
      >
        {activeVideo && (
          <div className="space-y-3">
            <div className="aspect-video overflow-hidden rounded-2xl bg-black">
              <video src={activeVideo.videoUrl} controls autoPlay className="h-full w-full" />
            </div>
            {activeVideo.description && <p className="text-xs text-slate-600">{activeVideo.description}</p>}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(submittingFor)}
        onClose={() => setSubmittingFor(null)}
        title={`Submit: ${submittingFor?.title || ""}`}
      >
        <form onSubmit={submitHomework} className="space-y-3 text-xs">
          <textarea
            required
            rows={4}
            placeholder="Write your homework notes, answers, or summary..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3"
          />
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Submit to Teacher
          </button>
        </form>
      </Modal>
    </div>
  );
}
