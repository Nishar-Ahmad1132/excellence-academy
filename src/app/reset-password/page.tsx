"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useToast } from "@/components/ui/toast";

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast({ title: "Passwords do not match", type: "error" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Reset failed", description: data.error, type: "error" });
        return;
      }
      toast({ title: "Password Reset!", description: data.message, type: "success" });
      router.push("/login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
      <BrandLogo />
      <h1 className="mt-5 text-xl font-extrabold text-[#0A1E46]">Set New Password</h1>
      <p className="mt-1 text-xs text-slate-500">
        Minimum 8 characters with at least one uppercase letter and one number.
      </p>
      <form onSubmit={handleReset} className="mt-5 space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#0A1E46] mb-1">New Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-[#0A1E46] mb-1">Confirm Password</label>
          <input
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#0A1E46] py-3 text-sm font-extrabold text-white hover:bg-[#1D4ED8]"
        >
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
      <Link href="/login" className="mt-4 block text-center text-xs font-bold text-[#1D4ED8]">
        Back to Sign In
      </Link>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center bg-gradient-to-br from-[#071533] via-[#0A1E46] to-[#1D4ED8] px-4 py-10">
      <Suspense fallback={<div className="text-center text-white">Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
