"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast";
import { loginSchema } from "@/lib/validators";
import type { z } from "zod";

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginValues) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Sign in failed", description: data.error, type: "error" });
        return;
      }
      toast({
        title: `Welcome back, ${data.user.fullName}`,
        description: `Redirecting to ${data.user.role} dashboard...`,
        type: "success",
      });
      router.push(data.redirectTo || `/${data.user.role}`);
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Unable to connect to server", type: "error" });
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue("email", email);
    setValue("password", password);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-gradient-to-br from-[#071533] via-[#0A1E46] to-[#1D4ED8] px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-bold text-blue-200 hover:text-[#FACC15]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Public Website
        </Link>

        <div className="rounded-3xl border border-white/15 bg-white p-7 sm:p-9 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <BrandLogo />
            <h1 className="mt-5 text-2xl font-extrabold text-[#0A1E46]">Portal Sign In</h1>
            <p className="mt-1 text-xs text-slate-500">
              Secure access for Admin, Teachers, and Students
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0A1E46] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  {...register("email")}
                  type="email"
                  autoComplete="email"
                  placeholder="name@excellenceacademy.in"
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#0A1E46]">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#0A1E46] py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {isSubmitting ? "Verifying Credentials..." : "Sign In to Dashboard"}
            </button>
          </form>

          {process.env.NODE_ENV !== "production" && (
            <div className="mt-6 rounded-2xl border border-blue-100 bg-[#F8FBFF] p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8] mb-2">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Quick Sign-In (Create Teachers &amp; Students inside Admin)
              </div>
              <button
                type="button"
                onClick={() => fillDemo("admin@excellenceacademy.in", "Admin@123")}
                className="w-full rounded-lg bg-[#0A1E46] px-3 py-2 text-xs font-bold text-[#FACC15] hover:opacity-90"
              >
                Fill Admin Credentials (admin@excellenceacademy.in)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
