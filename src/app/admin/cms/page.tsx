"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, Globe, Plus, Save, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

interface SectionRow {
  id: string;
  sectionKey: string;
  title: string;
  subtitle: string | null;
  displayOrder: number;
  isEnabled: boolean;
}

interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
}

interface TestimonialItem {
  id: string;
  authorName: string;
  authorRole: string;
  classOrBatch: string | null;
  scoreHighlight: string | null;
  quote: string;
}

export default function AdminCmsPage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [sections, setSections] = useState<SectionRow[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);

  const [newGal, setNewGal] = useState({
    title: "",
    category: "classroom",
    imageUrl: "/images/gallery-classroom.svg",
  });
  const [newTest, setNewTest] = useState({
    authorName: "",
    authorRole: "Student",
    classOrBatch: "10th SSC",
    scoreHighlight: "95%",
    quote: "",
  });

  const load = async () => {
    const res = await fetch("/api/admin/cms");
    const data = await res.json();
    setConfig(data.settings?.draftJson || data.settings?.valueJson || {});
    setSections(data.sections || []);
    setGallery(data.gallery || []);
    setTestimonials(data.testimonials || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const saveSettings = async (mode: "draft" | "publish") => {
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "settings", mode, config }),
    });
    if (res.ok) {
      toast({
        title: mode === "publish" ? "Website Published Live!" : "Draft Saved!",
        description:
          mode === "publish"
            ? "Public homepage now reflects your latest changes."
            : "Click Preview Draft to inspect before publishing.",
      });
    }
  };

  const moveSection = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    const updated = copy.map((s, i) => ({ ...s, displayOrder: i + 1 }));
    setSections(updated);
    await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "sections", sections: updated }),
    });
    toast({ title: "Section order updated" });
  };

  const toggleSection = async (id: string) => {
    const updated = sections.map((s) => (s.id === id ? { ...s, isEnabled: !s.isEnabled } : s));
    setSections(updated);
    await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "sections", sections: updated }),
    });
    toast({ title: "Section visibility updated" });
  };

  const addGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "gallery", ...newGal }),
    });
    if (res.ok) {
      toast({ title: "Gallery Image Added" });
      setNewGal({ ...newGal, title: "" });
      load();
    }
  };

  const deleteGallery = async (id: string) => {
    await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "gallery", action: "delete", id }),
    });
    load();
  };

  const addTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "testimonial", ...newTest }),
    });
    if (res.ok) {
      toast({ title: "Testimonial Added" });
      setNewTest({ ...newTest, authorName: "", quote: "" });
      load();
    }
  };

  const deleteTestimonial = async (id: string) => {
    await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "testimonial", action: "delete", id }),
    });
    load();
  };

  const field = (key: string, label: string, multiline = false) => (
    <div key={key}>
      <label className="font-bold text-[#0A1E46] block mb-1">{label}</label>
      {multiline ? (
        <textarea
          rows={2}
          value={String(config[key] || "")}
          onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
      ) : (
        <input
          value={String(config[key] || "")}
          onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Dynamic Website CMS</h2>
          <p className="text-xs text-slate-500">
            Edit homepage text, institute info, SEO metadata, section ordering, gallery &amp; testimonials without touching code.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/?preview=draft"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-[#1D4ED8]"
          >
            <Eye className="h-4 w-4" /> Preview Draft
          </Link>
          <button
            type="button"
            onClick={() => saveSettings("draft")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#0A1E46]"
          >
            <Save className="h-4 w-4" /> Save Draft
          </button>
          <button
            type="button"
            onClick={() => saveSettings("publish")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
          >
            <Globe className="h-4 w-4 text-[#FACC15]" /> Publish Live
          </button>
        </div>
      </div>

      {/* Site Config Editor */}
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-extrabold text-[#0A1E46]">Institute Branding, Hero &amp; SEO</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {field("instituteName", "Institute Name")}
          {field("tagline", "Tagline")}
          {field("directorName", "Director & Teacher Name")}
          {field("phone", "Contact Number")}
          {field("academicYear", "Active Admission Academic Year")}
          {field("admissionBadge", "Hero Admission Badge Text")}
          {field("heroHeading", "Hero Main Heading")}
          {field("heroSubheading", "Hero Subheading")}
          {field("timings", "Academy Timings")}
          {field("seoTitle", "SEO Page Title")}
        </div>
        {field("address", "Full Institute Address", true)}
        {field("heroDescription", "Hero Supporting Description", true)}
        {field("aboutDescription", "About Us Description", true)}
        {field("seoDescription", "SEO Meta Description", true)}
      </div>

      {/* Homepage Section Ordering & Enable/Disable */}
      <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-3">
        <h3 className="text-sm font-extrabold text-[#0A1E46]">Homepage Sections (Reorder &amp; Toggle)</h3>
        <div className="divide-y divide-slate-100">
          {sections.map((sec, idx) => (
            <div key={sec.id} className="flex items-center justify-between py-2.5 text-xs">
              <div>
                <span className="font-bold text-[#0A1E46]">{sec.title}</span>
                <span className="ml-2 text-[10px] text-slate-400">({sec.sectionKey})</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  className="rounded border border-slate-200 p-1 hover:bg-slate-50"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleSection(sec.id)}
                  className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${
                    sec.isEnabled
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {sec.isEnabled ? "Enabled" : "Disabled"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gallery & Testimonials Management */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-[#0A1E46]">Gallery Manager</h3>
          <form onSubmit={addGalleryItem} className="grid gap-2 sm:grid-cols-3 text-xs">
            <input
              required
              placeholder="Photo title"
              value={newGal.title}
              onChange={(e) => setNewGal({ ...newGal, title: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2"
            />
            <select
              value={newGal.category}
              onChange={(e) => setNewGal({ ...newGal, category: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="classroom">Classroom</option>
              <option value="achievements">Achievements</option>
              <option value="events">Events</option>
              <option value="celebrations">Celebrations</option>
              <option value="academic">Academic</option>
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0A1E46] px-3 py-2 font-bold text-white">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
          <div className="space-y-2">
            {gallery.map((g) => (
              <div key={g.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-2.5 text-xs">
                <div>
                  <div className="font-bold text-[#0A1E46]">{g.title}</div>
                  <div className="text-[10px] uppercase text-[#1D4ED8]">{g.category}</div>
                </div>
                <button type="button" onClick={() => deleteGallery(g.id)} className="text-red-600 p-1">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-[#0A1E46]">Testimonials &amp; Results</h3>
          <form onSubmit={addTestimonial} className="space-y-2 text-xs">
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                required
                placeholder="Author name"
                value={newTest.authorName}
                onChange={(e) => setNewTest({ ...newTest, authorName: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <input
                placeholder="Class / Score"
                value={newTest.scoreHighlight}
                onChange={(e) => setNewTest({ ...newTest, scoreHighlight: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2"
              />
              <button type="submit" className="rounded-xl bg-[#0A1E46] px-3 py-2 font-bold text-white">
                + Add Review
              </button>
            </div>
            <input
              required
              placeholder="Testimonial quote..."
              value={newTest.quote}
              onChange={(e) => setNewTest({ ...newTest, quote: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </form>
          <div className="space-y-2">
            {testimonials.map((t) => (
              <div key={t.id} className="flex items-start justify-between rounded-xl border border-slate-100 p-2.5 text-xs">
                <div>
                  <div className="font-bold text-[#0A1E46]">
                    {t.authorName} ({t.scoreHighlight})
                  </div>
                  <p className="text-slate-500 line-clamp-1">{t.quote}</p>
                </div>
                <button type="button" onClick={() => deleteTestimonial(t.id)} className="text-red-600 p-1">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
