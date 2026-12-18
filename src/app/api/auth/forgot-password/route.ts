import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { users, passwordResetTokens } from "@/db/schema";
import { forgotPasswordSchema } from "@/lib/validators";
import { checkRateLimit, hashToken } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseReady();
    const ip = request.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`forgot:${ip}`, 10, 60_000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    let devResetToken: string | undefined;
    if (user) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 mins

      await db.insert(passwordResetTokens).values({
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "PASSWORD_RESET_REQUESTED",
        entityType: "user",
        entityId: user.id,
        ipAddress: ip,
      });

      // Only expose direct reset token preview in non-production environments when SMTP isn't wired
      if (process.env.NODE_ENV !== "production") {
        devResetToken = rawToken;
      }
    }

    return NextResponse.json({
      message:
        "If an account exists for that email, password reset instructions have been generated.",
      ...(devResetToken ? { devResetUrl: `/reset-password?token=${devResetToken}` } : {}),
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
