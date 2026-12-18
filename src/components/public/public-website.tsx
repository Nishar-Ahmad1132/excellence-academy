"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  LineChart,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  MessageCircle,
  Phone,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { enquirySchema } from "@/lib/validators";
import type { SiteConfig } from "@/lib/public-data";
import { formatDate, formatDuration } from "@/lib/utils";
import type { z } from "zod";

type EnquiryFormValues = z.input<typeof enquirySchema>;

interface PublicWebsiteProps {
  siteConfig: SiteConfig;
  sections: {
    id: string;
    sectionKey: string;
    title: string;
    subtitle: string | null;
    displayOrder: number;
    isEnabled: boolean;
  }[];
  notices: {
    id: string;
    title: string;
    description: string;
    category: string;
    priority: string;
    attachmentUrl: string | null;
    publishAt: string | Date;
    expiryAt: string | Date | null;
    showInTicker: boolean;
  }[];
  classes: {
    id: string;
    name: string;
    slug: string;
    level: string;
    description: string | null;
    subjectsSummary: string | null;
    tuitionFeeMonthly: string;
    board: string;
  }[];
  subjects: { id: string; name: string; code: string; color: string }[];
  teachers: {
    id: string;
    fullName: string;
    photoUrl: string | null;
    designation: string;
    qualification: string;
    experienceYears: number;
    subjectsText: string;
    bio: string | null;
  }[];
  videos: {
    id: string;
    title: string;
    description: string | null;
    thumbnailUrl: string | null;
    videoUrl: string;
    videoSource: string;
    durationSeconds: number | null;
    classId: string | null;
    subjectId: string | null;
    className: string;
    subjectName: string;
    teacherName: string;
    viewsCount: number;
    createdAt: string | Date;
  }[];
  gallery: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    imageUrl: string;
  }[];
  testimonials: {
    id: string;
    authorName: string;
    authorRole: string;
    classOrBatch: string | null;
    achievementBadge: string | null;
    quote: string;
    rating: number;
    scoreHighlight: string | null;
  }[];
  isPreviewDraft?: boolean;
}

const COURSE_GROUPS = [
  {
    level: "kg",
    title: "KG (Junior & Senior KG)",
    range: "Kindergarten",
    subjects: "Phonics, English, Numbers, Rhymes & Creative Activity",
    description:
      "Warm, nurturing early learning environment that builds curiosity, reading readiness, and joyful classroom habits.",
    badge: "Morning Batches",
    color: "from-[#2563EB] to-[#1D4ED8]",
  },
  {
    level: "primary",
    title: "Primary School",
    range: "1st to 4th Standard",
    subjects: "All Subjects • English, Hindi, Mathematics & EVS",
    description:
      "Strong fundamentals in reading, writing, mental arithmetic, and daily homework support with personal attention.",
    badge: "Maharashtra Board",
    color: "from-[#0F295C] to-[#1D4ED8]",
  },
  {
    level: "secondary",
    title: "Secondary School (SSC)",
    range: "5th to 10th Standard",
    subjects: "All Subjects • Special Focus: Maths, Science, English & Hindi",
    description:
      "Board-aligned teaching, weekly unit test series, prelim mock exams, and targeted doubt-clearing sessions.",
    badge: "Flagship SSC Prep",
    color: "from-[#0A1E46] to-[#2563EB]",
  },
  {
    level: "higher_secondary",
    title: "Higher Secondary (HSC)",
    range: "11th & 12th Standard",
    subjects: "Mathematics, Science (Physics, Chemistry, Biology) & English",
    description:
      "In-depth HSC concept mastery, numerical problem solving, and exam-oriented paper analysis for top board scores.",
    badge: "Science & Maths",
    color: "from-[#1E3A8A] to-[#0A1E46]",
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    title: "Expert Teaching",
    desc: "Experienced Maharashtra State Board faculty led by Director Istekhar Ahmad.",
    icon: GraduationCap,
  },
  {
    title: "Regular Test Series",
    desc: "Weekly unit tests, chapter assessments & full-length board prelim exams.",
    icon: Target,
  },
  {
    title: "Personal Attention",
    desc: "Controlled batch sizes so every student is known, mentored, and supported.",
    icon: Users,
  },
  {
    title: "Doubt Solving",
    desc: "Dedicated one-on-one doubt clinics after every topic and test paper.",
    icon: HelpCircle,
  },
  {
    title: "Result-Oriented Learning",
    desc: "Structured notes, board answer presentation practice & scoring strategies.",
    icon: Award,
  },
  {
    title: "Student Progress Tracking",
    desc: "Digital attendance, marks analytics & parent-teacher progress updates.",
    icon: LineChart,
  },
];

export function PublicWebsite({
  siteConfig,
  sections,
  notices,
  classes,
  subjects,
  teachers,
  videos,
  gallery,
  testimonials,
  isPreviewDraft = false,
}: PublicWebsiteProps) {
  const { toast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<PublicWebsiteProps["videos"][0] | null>(
    null
  );
  const [selectedImage, setSelectedImage] = useState<PublicWebsiteProps["gallery"][0] | null>(
    null
  );
  const [videoClassFilter, setVideoClassFilter] = useState("all");
  const [videoSubjectFilter, setVideoSubjectFilter] = useState("all");
  const [galleryFilter, setGalleryFilter] = useState("all");
  const [noticeCategoryFilter, setNoticeCategoryFilter] = useState("all");

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      studentName: "",
      parentName: "",
      phone: "",
      email: "",
      interestedClass: "10th Standard (SSC)",
      message: "",
      source: "website",
    },
  });

  const tickerNotices = useMemo(
    () => notices.filter((n) => n.showInTicker),
    [notices]
  );

  const filteredNotices = useMemo(
    () =>
      noticeCategoryFilter === "all"
        ? notices
        : notices.filter((n) => n.category === noticeCategoryFilter),
    [notices, noticeCategoryFilter]
  );

  const filteredVideos = useMemo(
    () =>
      videos.filter((v) => {
        if (videoClassFilter !== "all" && v.classId !== videoClassFilter) return false;
        if (videoSubjectFilter !== "all" && v.subjectId !== videoSubjectFilter) return false;
        return true;
      }),
    [videos, videoClassFilter, videoSubjectFilter]
  );

  const filteredGallery = useMemo(
    () =>
      galleryFilter === "all"
        ? gallery
        : gallery.filter((g) => g.category === galleryFilter),
    [gallery, galleryFilter]
  );

  const enabledSectionKeys = useMemo(() => {
    const map = new Map<string, boolean>();
    sections.forEach((s) => map.set(s.sectionKey, s.isEnabled));
    return map;
  }, [sections]);

  const isSectionVisible = (key: string) =>
    enabledSectionKeys.has(key) ? enabledSectionKeys.get(key) : true;

  const openEnquiryWithClass = (classLabel: string) => {
    setValue("interestedClass", classLabel);
    setEnquiryModalOpen(true);
  };

  const onEnquirySubmit = async (values: EnquiryFormValues) => {
    try {
      const res = await fetch("/api/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Submission failed", description: data.error, type: "error" });
        return;
      }
      toast({
        title: "Admission Enquiry Received!",
        description: data.message,
        type: "success",
      });
      reset();
      setEnquiryModalOpen(false);
    } catch {
      toast({
        title: "Network error",
        description: "Could not send enquiry. Please call 9987375086.",
        type: "error",
      });
    }
  };

  const handleOpenVideo = (video: PublicWebsiteProps["videos"][0]) => {
    setSelectedVideo(video);
    fetch(`/api/public/videos/${video.id}/view`, { method: "POST" }).catch(() => {});
  };

  const phoneClean = (siteConfig.phone || "9987375086").replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${siteConfig.whatsappNumber || `91${phoneClean}`}`;

  const navLinks = [
    { label: "Home", href: "#home" },
    { label: "About Us", href: "#about" },
    { label: "Courses", href: "#courses" },
    { label: "Our Teachers", href: "#teachers" },
    { label: "Gallery", href: "#gallery" },
    { label: "Videos", href: "#videos" },
    { label: "Notices", href: "#notices" },
    { label: "Contact Us", href: "#contact" },
  ];

  const orderedSectionKeys =
    sections.length > 0
      ? sections.map((s) => s.sectionKey)
      : [
          "hero",
          "notifications",
          "general_info",
          "courses",
          "why_choose_us",
          "teachers",
          "videos",
          "gallery",
          "testimonials",
          "contact",
        ];

  const renderSection = (key: string) => {
    if (!isSectionVisible(key)) return null;

    switch (key) {
      case "hero":
        return (
          <section
            key="hero"
            id="home"
            className="relative overflow-hidden bg-gradient-to-br from-[#071533] via-[#0A1E46] to-[#1D4ED8] text-white"
          >
            <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#FACC15]/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#3B82F6]/25 blur-3xl" />

            <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="lg:col-span-7 space-y-6"
              >
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#FACC15]/50 bg-[#FACC15]/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{siteConfig.admissionBadge || "Admission Open 2027–28"}</span>
                  <span className="text-white/60">•</span>
                  <span className="text-white">KG to 12th Standard</span>
                </div>

                <div>
                  <p className="font-serif text-xl sm:text-2xl font-bold italic text-[#FACC15]">
                    {siteConfig.heroHeading || "Dream Big... Achieve Bigger!"}
                  </p>
                  <h1 className="mt-2 text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                    {siteConfig.heroSubheading || "Welcome to Excellence Academy"}
                  </h1>
                </div>

                <p className="max-w-2xl text-base sm:text-lg text-blue-100 leading-relaxed">
                  {siteConfig.heroDescription ||
                    "Quality Education, Better Tomorrow. Building Strong Foundations and Brighter Futures."}
                </p>

                <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
                  {["All Subjects", "English", "Hindi", "Mathematics", "Science"].map((sub) => (
                    <span
                      key={sub}
                      className="rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-blue-50 backdrop-blur-sm"
                    >
                      {sub}
                    </span>
                  ))}
                  <span className="rounded-lg border border-[#FACC15]/40 bg-[#F59E0B]/20 px-3 py-1.5 text-[#FDE047]">
                    {siteConfig.board || "Maharashtra State Board"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="#courses"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-6 py-3.5 text-sm font-extrabold text-[#0A1E46] shadow-lg shadow-amber-500/25 transition hover:bg-[#FACC15]"
                  >
                    <BookOpen className="h-4 w-4" />
                    Explore Courses
                  </a>
                  <button
                    type="button"
                    onClick={() => openEnquiryWithClass("10th Standard (SSC)")}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                  >
                    <Megaphone className="h-4 w-4 text-[#FACC15]" />
                    Enquire Now
                  </button>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#93C5FD]/30 px-5 py-3.5 text-sm font-semibold text-blue-100 hover:bg-white/10"
                  >
                    Student / Staff Portal
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/15">
                  <div>
                    <div className="text-xl sm:text-2xl font-extrabold text-[#FACC15]">KG–12th</div>
                    <div className="text-xs text-blue-200">All Standards</div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-extrabold text-[#FACC15]">Weekly</div>
                    <div className="text-xs text-blue-200">Test Series</div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-extrabold text-[#FACC15]">1-on-1</div>
                    <div className="text-xs text-blue-200">Doubt Solving</div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-extrabold text-[#FACC15]">9987375086</div>
                    <div className="text-xs text-blue-200">Direct Admission Line</div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.1 }}
                className="lg:col-span-5 relative"
              >
                <div className="relative rounded-3xl border border-white/20 bg-white/10 p-3 shadow-2xl backdrop-blur-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/hero-students.svg"
                    alt="Excellence Academy Students and Curriculum"
                    className="w-full rounded-2xl shadow-lg"
                  />
                  <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#071533]/85 px-4 py-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-5 w-5 text-[#FACC15]" />
                      <div>
                        <p className="font-bold text-white">
                          Director: {siteConfig.directorName || "Istekhar Ahmad"}
                        </p>
                        <p className="text-blue-200">Titwala East • Personal Attention Guaranteed</p>
                      </div>
                    </div>
                    <a
                      href={`tel:${phoneClean}`}
                      className="rounded-lg bg-[#FACC15] px-3 py-1.5 font-extrabold text-[#0A1E46]"
                    >
                      Call Now
                    </a>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>
        );

      case "notifications":
        return (
          <section key="notifications" id="notices" className="py-16 bg-white border-b border-blue-100">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    <Bell className="h-3.5 w-3.5" /> Live Circulars &amp; Announcements
                  </span>
                  <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#0A1E46]">
                    Important Notifications
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Admissions, unit test schedules, batch updates, and parent-teacher meetings.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["all", "admission", "exam", "batch", "ptm", "holiday"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNoticeCategoryFilter(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                        noticeCategoryFilter === cat
                          ? "bg-[#0A1E46] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-[#1D4ED8]"
                      }`}
                    >
                      {cat === "all" ? "All Notices" : cat === "ptm" ? "PTM" : cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredNotices.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                  No active notices in this category right now.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {filteredNotices.map((notice) => {
                    const isUrgent = notice.priority === "urgent";
                    const isImportant = notice.priority === "important";
                    return (
                      <div
                        key={notice.id}
                        className={`flex flex-col justify-between rounded-2xl border p-5 transition hover:shadow-md ${
                          isUrgent
                            ? "border-red-200 bg-red-50/50"
                            : isImportant
                            ? "border-amber-200 bg-amber-50/40"
                            : "border-blue-100 bg-[#F8FBFF]"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                isUrgent
                                  ? "bg-red-600 text-white"
                                  : isImportant
                                  ? "bg-[#F59E0B] text-[#0A1E46]"
                                  : "bg-[#1D4ED8] text-white"
                              }`}
                            >
                              {notice.priority}
                            </span>
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                              {notice.category}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-[#0A1E46] leading-snug">
                            {notice.title}
                          </h3>
                          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                            {notice.description}
                          </p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatDate(notice.publishAt)}
                          </span>
                          {notice.attachmentUrl && (
                            <a
                              href={notice.attachmentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline"
                            >
                              Attachment <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );

      case "general_info":
        return (
          <section key="general_info" id="about" className="py-16 bg-[#F8FBFF]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="grid gap-10 lg:grid-cols-12 items-start">
                <div className="lg:col-span-6 space-y-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                    <GraduationCap className="h-3.5 w-3.5" /> About &amp; General Information
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0A1E46] leading-tight">
                    {siteConfig.aboutTitle || "Nurturing Academic Excellence in Titwala East"}
                  </h2>
                  <p className="text-slate-600 leading-relaxed">
                    {siteConfig.aboutDescription}
                  </p>
                  <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0A1E46] text-xl font-extrabold text-[#FACC15]">
                        IA
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-[#0A1E46]">
                          {siteConfig.directorName || "Istekhar Ahmad"}
                        </h3>
                        <p className="text-xs font-bold text-[#1D4ED8]">
                          {siteConfig.directorTitle || "Director & Teacher"} • Excellence Academy
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          &ldquo;Join Today &amp; Take a Step Towards Success! Your Success is Our Mission.&rdquo;
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 grid gap-4 sm:grid-cols-2">
                  {[
                    {
                      label: "Academic Year",
                      value: siteConfig.academicYear || "2027–28",
                      sub: "Admissions Open for New Batches",
                      icon: Calendar,
                    },
                    {
                      label: "Classes & Board",
                      value: siteConfig.classesOffered || "KG to 12th Standard",
                      sub: siteConfig.board || "Maharashtra State Board",
                      icon: BookOpen,
                    },
                    {
                      label: "Academy Timings",
                      value: "7:00 AM – 8:30 PM",
                      sub: siteConfig.timings || "Morning & Evening Batches (Mon–Sat)",
                      icon: Clock,
                    },
                    {
                      label: "Subjects Covered",
                      value: "All Core Subjects",
                      sub: siteConfig.subjectsList || "English, Hindi, Mathematics, Science",
                      icon: CheckCircle2,
                    },
                    {
                      label: "Contact Number",
                      value: siteConfig.phone || "9987375086",
                      sub: "Call or WhatsApp for Counseling",
                      icon: Phone,
                    },
                    {
                      label: "Institute Campus",
                      value: "Titwala East – 421102",
                      sub: "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon",
                      icon: MapPin,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm hover:border-blue-300 transition"
                    >
                      <item.icon className="h-5 w-5 text-[#1D4ED8] mb-2.5" />
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {item.label}
                      </div>
                      <div className="mt-1 text-base font-extrabold text-[#0A1E46]">
                        {item.value}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">{item.sub}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case "courses":
        return (
          <section key="courses" id="courses" className="py-16 bg-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                  <BookOpen className="h-3.5 w-3.5" /> KG to 12th Standard • Maharashtra State Board
                </span>
                <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0A1E46]">
                  Our Courses &amp; Classes
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Structured foundation and board-focused programs with small batch sizes and regular test series.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {COURSE_GROUPS.map((group) => (
                  <div
                    key={group.level}
                    className="group flex flex-col justify-between rounded-2xl border border-blue-100 bg-[#F8FBFF] overflow-hidden shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div>
                      <div className={`bg-gradient-to-r ${group.color} p-5 text-white`}>
                        <span className="inline-block rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#0A1E46]">
                          {group.badge}
                        </span>
                        <h3 className="mt-2.5 text-lg font-extrabold">{group.title}</h3>
                        <p className="text-xs text-blue-100 font-semibold">{group.range}</p>
                      </div>
                      <div className="p-5 space-y-3">
                        <div>
                          <div className="text-[11px] font-bold uppercase text-slate-400">
                            Subjects Covered
                          </div>
                          <p className="mt-1 text-xs font-semibold text-[#0A1E46]">
                            {group.subjects}
                          </p>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {group.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5">
                      <button
                        type="button"
                        onClick={() => openEnquiryWithClass(group.range)}
                        className="w-full rounded-xl bg-[#0A1E46] py-2.5 text-xs font-bold text-white transition hover:bg-[#1D4ED8]"
                      >
                        Enquire Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dynamic active classes list managed by Admin */}
              {classes.length > 0 && (
                <div className="mt-10 rounded-2xl border border-blue-100 bg-[#EFF6FF]/60 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h3 className="text-sm font-extrabold text-[#0A1E46]">
                      Active Standards &amp; Batch Enrollments
                    </h3>
                    <span className="text-xs font-semibold text-[#1D4ED8]">
                      Managed live from Academy Administration
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {classes.map((cls) => (
                      <div
                        key={cls.id}
                        className="flex items-center justify-between rounded-xl bg-white p-3.5 border border-blue-100"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#0A1E46]">{cls.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {cls.subjectsSummary || "All Subjects"}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEnquiryWithClass(cls.name)}
                          className="shrink-0 rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-[#FACC15]"
                        >
                          Join
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );

      case "why_choose_us":
        return (
          <section
            key="why_choose_us"
            className="py-16 bg-gradient-to-b from-[#0A1E46] to-[#0F295C] text-white"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/40 px-3 py-1 text-xs font-bold text-[#FACC15]">
                  <Star className="h-3.5 w-3.5" /> The Excellence Advantage
                </span>
                <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold">
                  Why Choose Excellence Academy?
                </h2>
                <p className="mt-2 text-sm text-blue-200">
                  Every system in our institute is designed around conceptual clarity, consistent testing, and individual care.
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {WHY_CHOOSE_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm transition hover:bg-white/10"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F59E0B] text-[#0A1E46] shadow-md">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-sm text-blue-100 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case "teachers":
        return (
          <section key="teachers" id="teachers" className="py-16 bg-[#F8FBFF]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                  <Users className="h-3.5 w-3.5" /> Dedicated Faculty
                </span>
                <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0A1E46]">
                  Meet Our Teachers
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Passionate subject specialists focused on strong concepts and board exam confidence.
                </p>
              </div>

              {teachers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center text-sm text-slate-500">
                  Teacher profiles added from the Admin Dashboard will appear here automatically.
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {teachers.map((teacher, idx) => (
                    <div
                      key={teacher.id}
                      className="flex flex-col rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition hover:shadow-lg"
                    >
                      <div className="flex items-center gap-4">
                        {teacher.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={teacher.photoUrl}
                            alt={teacher.fullName}
                            className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#F59E0B]/50"
                          />
                        ) : (
                          <div
                            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold ${
                              idx === 0
                                ? "bg-[#0A1E46] text-[#FACC15]"
                                : "bg-[#EFF6FF] text-[#1D4ED8]"
                            }`}
                          >
                            {teacher.fullName
                              .split(" ")
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join("")}
                          </div>
                        )}
                        <div>
                          <h3 className="text-base font-extrabold text-[#0A1E46]">
                            {teacher.fullName}
                          </h3>
                          <p className="text-xs font-bold text-[#1D4ED8]">{teacher.designation}</p>
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-900">
                          {teacher.qualification}
                        </span>
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[#0A1E46]">
                          {teacher.experienceYears}+ yrs exp
                        </span>
                      </div>
                      <p className="mt-3 text-xs font-bold text-slate-700">
                        Subjects: {teacher.subjectsText}
                      </p>
                      {teacher.bio && (
                        <p className="mt-2 text-xs text-slate-500 leading-relaxed line-clamp-3">
                          {teacher.bio}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case "videos":
        return (
          <section key="videos" id="videos" className="py-16 bg-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                    <Video className="h-3.5 w-3.5" /> Free Public Concept Lessons
                  </span>
                  <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0A1E46]">
                    Video Learning Hub
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Explore subject-wise educational lectures uploaded by Excellence Academy teachers.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <select
                    value={videoClassFilter}
                    onChange={(e) => setVideoClassFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A1E46]"
                    aria-label="Filter videos by class"
                  >
                    <option value="all">All Classes</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={videoSubjectFilter}
                    onChange={(e) => setVideoSubjectFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0A1E46]"
                    aria-label="Filter videos by subject"
                  >
                    <option value="all">All Subjects</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredVideos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                  No public videos match the selected class/subject filter.
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredVideos.map((vid) => (
                    <div
                      key={vid.id}
                      className="group overflow-hidden rounded-2xl border border-blue-100 bg-[#F8FBFF] shadow-sm transition hover:shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => handleOpenVideo(vid)}
                        className="relative block w-full aspect-video overflow-hidden bg-[#0A1E46] text-left"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={vid.thumbnailUrl || "/images/video-math.svg"}
                          alt={vid.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-90 group-hover:bg-black/35">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F59E0B] text-[#0A1E46] shadow-lg transition group-hover:scale-110">
                            <Play className="h-5 w-5 fill-current ml-0.5" />
                          </span>
                        </span>
                        <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                          {formatDuration(vid.durationSeconds)}
                        </span>
                      </button>
                      <div className="p-4">
                        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                          <span className="rounded bg-blue-100 px-2 py-0.5 text-[#1D4ED8]">
                            {vid.className}
                          </span>
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-900">
                            {vid.subjectName}
                          </span>
                        </div>
                        <h3 className="mt-2 text-sm font-bold text-[#0A1E46] line-clamp-2">
                          {vid.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                          By {vid.teacherName} • {vid.viewsCount} views
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case "gallery":
        return (
          <section key="gallery" id="gallery" className="py-16 bg-[#F8FBFF]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                    <Sparkles className="h-3.5 w-3.5" /> Life at Excellence Academy
                  </span>
                  <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0A1E46]">
                    Campus &amp; Achievements Gallery
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["all", "classroom", "achievements", "events", "celebrations", "academic"].map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGalleryFilter(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                          galleryFilter === cat
                            ? "bg-[#1D4ED8] text-white"
                            : "bg-white border border-slate-200 text-slate-600 hover:bg-blue-50"
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>
              </div>

              {filteredGallery.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-10 text-center text-sm text-slate-500">
                  No gallery photos published yet. Upload images from Admin Dashboard &rarr; Website CMS.
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredGallery.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedImage(item)}
                      className="group overflow-hidden rounded-2xl border border-blue-100 bg-white text-left shadow-sm transition hover:shadow-lg"
                    >
                      <span className="block aspect-[16/10] overflow-hidden bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </span>
                      <span className="block p-4">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                          {item.category}
                        </span>
                        <span className="mt-1 block text-sm font-bold text-[#0A1E46]">{item.title}</span>
                        {item.description && (
                          <span className="mt-1 block text-xs text-slate-500 line-clamp-2">
                            {item.description}
                          </span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case "testimonials":
        return (
          <section key="testimonials" className="py-16 bg-white">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <Award className="h-3.5 w-3.5" /> Proven Track Record
                </span>
                <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0A1E46]">
                  Student Testimonials &amp; Results
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Hear from our achievers and parents across Titwala East.
                </p>
              </div>
              {testimonials.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
                  Student testimonials and academic results will appear here once added from the Admin CMS.
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  {testimonials.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-[#F8FBFF] p-6 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex gap-0.5 text-[#F59E0B]">
                            {Array.from({ length: t.rating || 5 }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 fill-current" />
                            ))}
                          </div>
                          {t.scoreHighlight && (
                            <span className="rounded-full bg-[#0A1E46] px-2.5 py-0.5 text-[11px] font-extrabold text-[#FACC15]">
                              {t.scoreHighlight}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed italic">
                          &ldquo;{t.quote}&rdquo;
                        </p>
                      </div>
                      <div className="mt-5 pt-4 border-t border-slate-200/70">
                        <div className="text-sm font-extrabold text-[#0A1E46]">{t.authorName}</div>
                        <div className="text-xs font-semibold text-[#1D4ED8]">
                          {t.authorRole} {t.classOrBatch ? `• ${t.classOrBatch}` : ""}
                        </div>
                        {t.achievementBadge && (
                          <div className="mt-1.5 inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            {t.achievementBadge}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );

      case "contact":
        return (
          <section key="contact" id="contact" className="py-16 bg-[#F0F7FF]">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                      <Phone className="h-3.5 w-3.5" /> Get In Touch
                    </span>
                    <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold text-[#0A1E46]">
                      Visit or Enquire Today
                    </h2>
                    <p className="mt-2 text-sm text-slate-600">
                      Speak directly with Director Istekhar Ahmad or submit an online admission enquiry.
                    </p>
                  </div>

                  <div className="space-y-4 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
                    <div className="flex items-start gap-3">
                      <Phone className="h-5 w-5 text-[#1D4ED8] mt-0.5" />
                      <div>
                        <div className="text-xs font-bold uppercase text-slate-400">Phone</div>
                        <a
                          href={`tel:${phoneClean}`}
                          className="text-lg font-extrabold text-[#0A1E46] hover:text-[#1D4ED8]"
                        >
                          {siteConfig.phone || "9987375086"}
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 text-[#DC2626] mt-0.5 shrink-0" />
                      <div>
                        <div className="text-xs font-bold uppercase text-slate-400">Address</div>
                        <p className="text-sm font-medium text-slate-700 leading-relaxed">
                          {siteConfig.address ||
                            "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East – 421102, Maharashtra, India."}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="h-5 w-5 text-[#1D4ED8] mt-0.5" />
                      <div>
                        <div className="text-xs font-bold uppercase text-slate-400">Email</div>
                        <p className="text-sm font-semibold text-[#0A1E46]">
                          {siteConfig.email || "admissions@excellenceacademy.in"}
                        </p>
                      </div>
                    </div>
                    <div className="pt-2 flex flex-wrap gap-3">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp Us
                      </a>
                      <a
                        href={`tel:${phoneClean}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0A1E46] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8]"
                      >
                        <Phone className="h-4 w-4" />
                        Call 9987375086
                      </a>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                    <iframe
                      title="Excellence Academy Location Map"
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(
                        siteConfig.mapEmbedQuery || "Titwala East, Thane, Maharashtra 421102"
                      )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                      className="h-56 w-full border-0"
                      loading="lazy"
                    />
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="rounded-3xl border border-blue-100 bg-white p-6 sm:p-8 shadow-lg">
                    <div className="mb-6">
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                        Online Admission Enquiry
                      </span>
                      <h3 className="mt-2 text-2xl font-extrabold text-[#0A1E46]">
                        Book a Free Academic Counseling Call
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Fill out the form below — saved directly to our admission desk.
                      </p>
                    </div>

                    <form onSubmit={handleSubmit(onEnquirySubmit)} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                            Student Full Name *
                          </label>
                          <input
                            {...register("studentName")}
                            placeholder="e.g. Aarav Deshmukh"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                          />
                          {errors.studentName && (
                            <p className="mt-1 text-xs text-red-600">
                              {errors.studentName.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                            Parent / Guardian Name *
                          </label>
                          <input
                            {...register("parentName")}
                            placeholder="e.g. Ramesh Deshmukh"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                          />
                          {errors.parentName && (
                            <p className="mt-1 text-xs text-red-600">
                              {errors.parentName.message}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                            Mobile / WhatsApp Number *
                          </label>
                          <input
                            {...register("phone")}
                            placeholder="10-digit mobile number"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                          />
                          {errors.phone && (
                            <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                          )}
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                            Interested Class / Standard *
                          </label>
                          <select
                            {...register("interestedClass")}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                          >
                            <option value="KG">KG (Junior / Senior KG)</option>
                            <option value="1st to 4th Standard">Primary (1st to 4th Standard)</option>
                            <option value="5th to 7th Standard">Middle (5th to 7th Standard)</option>
                            <option value="8th Standard">8th Standard</option>
                            <option value="9th Standard">9th Standard</option>
                            <option value="10th Standard (SSC)">10th Standard (SSC Board)</option>
                            <option value="11th Standard">11th Standard</option>
                            <option value="12th Standard (HSC)">12th Standard (HSC Board)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                          Email (Optional)
                        </label>
                        <input
                          {...register("email")}
                          type="email"
                          placeholder="parent@example.com"
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                          Message / Preferred Batch Timing
                        </label>
                        <textarea
                          {...register("message")}
                          rows={3}
                          placeholder="Share subjects of interest, current school, or preferred batch timing..."
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A1E46] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1D4ED8] disabled:opacity-50"
                      >
                        <Send className="h-4 w-4 text-[#FACC15]" />
                        {isSubmitting ? "Submitting Enquiry..." : "Submit Admission Enquiry"}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FBFF]">
      {isPreviewDraft && (
        <div className="bg-[#F59E0B] px-4 py-2 text-center text-xs font-extrabold text-[#0A1E46]">
          CMS DRAFT PREVIEW MODE — Changes shown here are unpublished drafts.{" "}
          <Link href="/admin/cms" className="underline ml-2">
            Return to CMS Editor
          </Link>
        </div>
      )}

      {/* Announcement Ticker */}
      {tickerNotices.length > 0 && (
        <div className="bg-[#0A1E46] border-b border-white/10 text-white py-2 overflow-hidden">
          <div className="mx-auto max-w-7xl px-4 flex items-center gap-3">
            <span className="shrink-0 rounded-md bg-[#DC2626] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
              Latest
            </span>
            <div className="overflow-hidden flex-1">
              <div className="animate-ticker gap-12 text-xs font-medium text-blue-100">
                {[...tickerNotices, ...tickerNotices].map((n, i) => (
                  <a
                    key={`${n.id}-${i}`}
                    href="#notices"
                    className="inline-flex items-center gap-2 hover:text-[#FACC15]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FACC15]" />
                    <span className="font-bold text-[#FACC15]">{n.title}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Header Navigation */}
      <header className="sticky top-0 z-40 border-b border-blue-100 bg-white/95 backdrop-blur-md shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="#home">
            <BrandLogo
              instituteName={siteConfig.instituteName || "EXCELLENCE ACADEMY"}
              tagline={siteConfig.tagline || "The Path to Success"}
            />
          </Link>

          <nav className="hidden xl:flex items-center gap-5 text-xs font-bold text-[#0A1E46]">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="transition hover:text-[#1D4ED8]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2 text-xs font-bold text-[#0A1E46] transition hover:bg-blue-100"
            >
              Student Login
            </Link>
            <button
              type="button"
              onClick={() => openEnquiryWithClass("10th Standard (SSC)")}
              className="rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0A1E46] shadow-sm transition hover:bg-[#FACC15]"
            >
              Admission Enquiry
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="xl:hidden rounded-xl border border-slate-200 p-2 text-[#0A1E46]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2 text-xs font-bold text-[#0A1E46] hover:bg-blue-50"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 flex gap-2">
              <Link
                href="/login"
                className="flex-1 rounded-xl border border-blue-200 py-2.5 text-center text-xs font-bold text-[#0A1E46]"
              >
                Student Login
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openEnquiryWithClass("10th Standard (SSC)");
                }}
                className="flex-1 rounded-xl bg-[#F59E0B] py-2.5 text-xs font-extrabold text-[#0A1E46]"
              >
                Admission Enquiry
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Dynamic Sections */}
      <main className="flex-1">{orderedSectionKeys.map((k) => renderSection(k))}</main>

      {/* Footer */}
      <footer className="bg-[#071533] text-white border-t border-white/10">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandLogo
              dark
              instituteName={siteConfig.instituteName || "EXCELLENCE ACADEMY"}
              tagline={siteConfig.tagline || "The Path to Success"}
            />
            <p className="text-xs text-blue-200 leading-relaxed">
              {siteConfig.footerDescription ||
                "Quality Education, Better Tomorrow. Coaching classes for KG to 12th Standard (Maharashtra State Board) in Titwala East."}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15] mb-3">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs text-blue-100">
              {navLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="hover:text-[#FACC15]">
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href="/login" className="hover:text-[#FACC15]">
                  Portal Login (Admin / Teacher / Student)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15] mb-3">
              Classes &amp; Subjects
            </h4>
            <ul className="space-y-2 text-xs text-blue-100">
              <li>KG (Junior &amp; Senior KG)</li>
              <li>Primary School (1st – 4th Std)</li>
              <li>Secondary School (5th – 10th SSC)</li>
              <li>Higher Secondary (11th – 12th HSC)</li>
              <li className="text-[#FACC15] font-semibold">
                All Subjects • English • Hindi • Maths • Science
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#FACC15]">
              Contact Details
            </h4>
            <p className="text-xs text-blue-100 leading-relaxed">
              {siteConfig.address ||
                "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East – 421102, Maharashtra, India."}
            </p>
            <p className="text-sm font-extrabold text-[#FACC15]">
              Mob: {siteConfig.phone || "9987375086"}
            </p>
            <div className="flex gap-2 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-600"
              >
                WhatsApp
              </a>
              <a
                href={siteConfig.socialLinks?.youtube || "#"}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-red-600"
              >
                YouTube
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-blue-300">
          © {new Date().getFullYear()} {siteConfig.instituteName || "Excellence Academy"} –{" "}
          {siteConfig.tagline || "The Path to Success"}. Directed by{" "}
          {siteConfig.directorName || "Istekhar Ahmad"}. All rights reserved.
        </div>
      </footer>

      {/* Admission Enquiry Quick Modal */}
      <Modal
        open={enquiryModalOpen}
        onClose={() => setEnquiryModalOpen(false)}
        title="Admission Enquiry – Excellence Academy"
        subtitle="KG to 12th Standard • Maharashtra State Board • Call 9987375086"
      >
        <form onSubmit={handleSubmit(onEnquirySubmit)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                Student Name *
              </label>
              <input
                {...register("studentName")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="Student full name"
              />
              {errors.studentName && (
                <p className="mt-1 text-xs text-red-600">{errors.studentName.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                Parent Name *
              </label>
              <input
                {...register("parentName")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="Parent / guardian name"
              />
              {errors.parentName && (
                <p className="mt-1 text-xs text-red-600">{errors.parentName.message}</p>
              )}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                Phone Number *
              </label>
              <input
                {...register("phone")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="10-digit mobile number"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                Interested Class *
              </label>
              <input
                {...register("interestedClass")}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#0A1E46] mb-1">Message</label>
            <textarea
              {...register("message")}
              rows={2}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              placeholder="Preferred timing or subjects..."
            />
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#0A1E46] py-3 text-sm font-extrabold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {isSubmitting ? "Sending..." : "Submit Admission Enquiry"}
          </button>
        </form>
      </Modal>

      {/* Video Player Modal */}
      <Modal
        open={Boolean(selectedVideo)}
        onClose={() => setSelectedVideo(null)}
        title={selectedVideo?.title || "Video Lecture"}
        subtitle={
          selectedVideo
            ? `${selectedVideo.className} • ${selectedVideo.subjectName} • ${selectedVideo.teacherName}`
            : ""
        }
        maxWidth="2xl"
      >
        {selectedVideo && (
          <div className="space-y-4">
            <div className="aspect-video overflow-hidden rounded-2xl bg-black">
              {selectedVideo.videoUrl.includes("youtube.com") ||
              selectedVideo.videoUrl.includes("youtu.be") ? (
                <iframe
                  src={selectedVideo.videoUrl.replace("watch?v=", "embed/")}
                  className="h-full w-full"
                  allowFullScreen
                  title={selectedVideo.title}
                />
              ) : (
                <video
                  src={selectedVideo.videoUrl}
                  controls
                  autoPlay
                  className="h-full w-full"
                />
              )}
            </div>
            {selectedVideo.description && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedVideo.description}
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Gallery Lightbox Modal */}
      <Modal
        open={Boolean(selectedImage)}
        onClose={() => setSelectedImage(null)}
        title={selectedImage?.title || "Gallery"}
        subtitle={selectedImage?.category?.toUpperCase()}
        maxWidth="xl"
      >
        {selectedImage && (
          <div className="space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedImage.imageUrl}
              alt={selectedImage.title}
              className="w-full rounded-2xl object-contain max-h-[65vh]"
            />
            {selectedImage.description && (
              <p className="text-sm text-slate-600">{selectedImage.description}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
