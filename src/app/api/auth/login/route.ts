import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { users, profiles } from "@/db/schema";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit, setSessionCookie, verifyPassword } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseReady();
    const ip = request.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`login:${ip}`, 25, 60_000)) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute and try again." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.status !== "active") {
      return NextResponse.json(
        { error: "Your account is currently inactive. Contact Excellence Academy office." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const [profile] = await db
      .select({ fullName: profiles.fullName })
      .from(profiles)
      .where(eq(profiles.userId, user.id))
      .limit(1);

    const fullName = profile?.fullName || user.email;
    const role = user.role as "admin" | "teacher" | "student";

    await db
      .update(users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, user.id));

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role,
      fullName,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: role,
      action: "AUTH_LOGIN",
      entityType: "user",
      entityId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        role,
        fullName,
      },
      redirectTo: `/${role}`,
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Unable to sign in right now" }, { status: 500 });
  }
}
