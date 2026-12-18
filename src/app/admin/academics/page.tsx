"use client";

import React, { useEffect, useState } from "react";
import { Award, BookOpen, Plus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils";

interface AssignmentRow {
  id: string;
  title: string;
  description: string;
  type: string;
  className: string;
  batchName: string;
  subjectName: string;
  dueDate: string | null;
  submissionsCount: number;
}

interface ExamRow {
  id: string;
  title: string;
  examType: string;
  classId: string;
  batchId: string | null;
  className: string;
  batchName: string;
  subjectName: string;
  examDate: string;
  startTime: string;
  endTime: string;
  maxMarks: number;
  status: string;
  results: { studentId: string; studentName: string; marksObtained: string; grade: string }[];
}

interface StudentSimple {
  id: string;
  fullName: string;
  studentCode: string;
  classId: string | null;
  batchId: string | null;
}

export default function AdminAcademicsPage() {
  const { toast } = useToast();
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [students, setStudents] = useState<StudentSimple[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);

  const [hwOpen, setHwOpen] = useState(false);
  const [examOpen, setExamOpen] = useState(false);
  const [marksExam, setMarksExam] = useState<ExamRow | null>(null);
  const [marksMap, setMarksMap] = useState<Record<string, string>>({});

  const [hwForm, setHwForm] = useState({
    title: "",
    description: "",
    type: "homework",
    classId: "",
    batchId: "",
    subjectId: "",
    dueDate: new Date().toISOString().slice(0, 10),
    maxMarks: 20,
  });

  const [examForm, setExamForm] = useState({
    title: "",
    examType: "unit_test",
    classId: "",
    batchId: "",
    subjectId: "",
    examDate: new Date().toISOString().slice(0, 10),
    maxMarks: 50,
    passingMarks: 18,
    syllabus: "",
  });

  const load = async () => {
    const [aRes, cRes, bRes] = await Promise.all([
      fetch("/api/admin/academics"),
      fetch("/api/admin/classes"),
      fetch("/api/admin/batches"),
    ]);
    const [a, c, b] = await Promise.all([aRes.json(), cRes.json(), bRes.json()]);
    setAssignments(a.assignments || []);
    setExams(a.examinations || []);
    setStudents(a.students || []);
    setClasses(c.classes || []);
    setSubjects(c.subjects || []);
    setBatches(b.batches || []);
    if (c.classes?.[0]) {
      setHwForm((f) => ({ ...f, classId: f.classId || c.classes[0].id }));
      setExamForm((f) => ({ ...f, classId: f.classId || c.classes[0].id }));
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const createHw = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "assignment", ...hwForm }),
    });
    if (res.ok) {
      toast({ title: "Homework / Material Posted" });
      setHwOpen(false);
      load();
    }
  };

  const createExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "examination", ...examForm }),
    });
    if (res.ok) {
      toast({ title: "Examination Scheduled" });
      setExamOpen(false);
      load();
    }
  };

  const openMarksEntry = (exam: ExamRow) => {
    setMarksExam(exam);
    const initial: Record<string, string> = {};
    exam.results.forEach((r) => {
      initial[r.studentId] = String(r.marksObtained);
    });
    setMarksMap(initial);
  };

  const saveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marksExam) return;
    const targetStudents = students.filter((s) =>
      marksExam.batchId ? s.batchId === marksExam.batchId : s.classId === marksExam.classId
    );
    const entries = targetStudents.map((st) => ({
      studentId: st.id,
      marksObtained: Number(marksMap[st.id] || 0),
    }));
    const res = await fetch("/api/admin/academics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "marks", examinationId: marksExam.id, entries }),
    });
    if (res.ok) {
      toast({ title: "Marks Published!", description: "Students notified of results." });
      setMarksExam(null);
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Exams, Results &amp; Homework</h2>
          <p className="text-xs text-slate-500">
            Schedule unit tests, publish marks, and assign homework or study materials.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setHwOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#0A1E46]"
          >
            <BookOpen className="h-4 w-4 text-[#1D4ED8]" /> + Post Homework
          </button>
          <button
            type="button"
            onClick={() => setExamOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4 text-[#FACC15]" /> Schedule Test
          </button>
        </div>
      </div>

      {/* Examinations */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-[#0A1E46] flex items-center gap-2">
          <Award className="h-4 w-4 text-[#F59E0B]" /> Test Series &amp; Examinations
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {exams.map((ex) => (
            <div key={ex.id} className="rounded-xl border border-blue-100 bg-[#F8FBFF] p-4 text-xs space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                    {ex.examType.replace("_", " ")}
                  </span>
                  <h4 className="mt-1 text-sm font-extrabold text-[#0A1E46]">{ex.title}</h4>
                  <p className="text-slate-500">
                    {ex.className} • {ex.subjectName} • {formatDate(ex.examDate)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openMarksEntry(ex)}
                  className="rounded-lg bg-[#0A1E46] px-3 py-1.5 font-bold text-[#FACC15]"
                >
                  Enter Marks
                </button>
              </div>
              <div className="text-[11px] text-slate-600">
                Max Marks: {ex.maxMarks} • Status:{" "}
                <span className="font-bold uppercase text-emerald-700">{ex.status.replace("_", " ")}</span> •{" "}
                {ex.results.length} graded
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Homework & Assignments */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-[#0A1E46]">Active Homework &amp; Study Materials</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {assignments.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
              <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                {a.type.replace("_", " ")}
              </span>
              <h4 className="font-bold text-[#0A1E46]">{a.title}</h4>
              <p className="text-slate-600 line-clamp-2">{a.description}</p>
              <p className="text-[11px] text-slate-400">
                {a.className} • Due: {formatDate(a.dueDate)} • {a.submissionsCount} submission(s)
              </p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={hwOpen} onClose={() => setHwOpen(false)} title="Assign Homework / Study Material">
        <form onSubmit={createHw} className="space-y-3 text-xs">
          <input
            required
            placeholder="Title"
            value={hwForm.title}
            onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
          <textarea
            required
            rows={3}
            placeholder="Instructions..."
            value={hwForm.description}
            onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={hwForm.classId}
              onChange={(e) => setHwForm({ ...hwForm, classId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={hwForm.batchId}
              onChange={(e) => setHwForm({ ...hwForm, batchId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={hwForm.subjectId}
              onChange={(e) => setHwForm({ ...hwForm, subjectId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">Subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Post Homework
          </button>
        </form>
      </Modal>

      <Modal open={examOpen} onClose={() => setExamOpen(false)} title="Schedule Examination / Unit Test">
        <form onSubmit={createExam} className="space-y-3 text-xs">
          <input
            required
            placeholder="Test Title (e.g. SSC Unit Test 3 - Maths)"
            value={examForm.title}
            onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={examForm.classId}
              onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={examForm.batchId}
              onChange={(e) => setExamForm({ ...examForm, batchId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={examForm.examDate}
              onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="number"
              placeholder="Max Marks"
              value={examForm.maxMarks}
              onChange={(e) => setExamForm({ ...examForm, maxMarks: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2"
            />
            <input
              placeholder="Syllabus"
              value={examForm.syllabus}
              onChange={(e) => setExamForm({ ...examForm, syllabus: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Schedule Test
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(marksExam)}
        onClose={() => setMarksExam(null)}
        title={`Marks Entry — ${marksExam?.title || ""}`}
        subtitle={`Max Marks: ${marksExam?.maxMarks || 0}`}
      >
        {marksExam && (
          <form onSubmit={saveMarks} className="space-y-3 text-xs">
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {students
                .filter((s) =>
                  marksExam.batchId ? s.batchId === marksExam.batchId : s.classId === marksExam.classId
                )
                .map((st) => (
                  <div key={st.id} className="flex items-center justify-between py-2">
                    <div>
                      <div className="font-bold text-[#0A1E46]">{st.fullName}</div>
                      <div className="text-[10px] text-slate-400">{st.studentCode}</div>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={marksExam.maxMarks}
                      step="0.5"
                      value={marksMap[st.id] ?? ""}
                      onChange={(e) => setMarksMap({ ...marksMap, [st.id]: e.target.value })}
                      placeholder={`/${marksExam.maxMarks}`}
                      className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-right font-bold"
                    />
                  </div>
                ))}
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
              Save &amp; Publish Results
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
