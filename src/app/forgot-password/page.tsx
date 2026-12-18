"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Mail } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast";
import { forgotPasswordSchema } from "@/lib/validators";
import type { z } from "zod";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: ForgotValues) => {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Reset Request Sent", description: data.message, type: "success" });
    if (data.devResetUrl) {
      setDevResetUrl(data.devResetUrl);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-gradient-to-br from-[#071533] via-[#0A1E46] to-[#1D4ED8] px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <Link
          href="/login"
          className="mb-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
        <div className="mb-6">
          <BrandLogo />
          <h1 className="mt-5 text-xl font-extrabold text-[#0A1E46]">Forgot Password</h1>
          <p className="mt-1 text-xs text-slate-500">
            Enter your registered email address to receive a password reset link.
          </p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#0A1E46] mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                {...register("email")}
                type="email"
                placeholder="you@excellenceacademy.in"
                className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#0A1E46] py-3 text-sm font-extrabold text-white hover:bg-[#1D4ED8]"
          >
            {isSubmitting ? "Generating Reset Link..." : "Send Reset Link"}
          </button>
        </form>
        {devResetUrl && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <p className="font-bold">Development Reset Link:</p>
            <Link href={devResetUrl} className="underline break-all text-[#1D4ED8]">
              {devResetUrl}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
