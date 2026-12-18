import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { users, profiles, teachers, students } from "@/db/schema";

export type UserRole = "admin" | "teacher" | "student";

export interface SessionPayload {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string;
}

export const SESSION_COOKIE_NAME = "ea_session";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.JWT_SECRET ||
    "excellence-academy-titwala-dev-secret-change-in-prod-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.userId || !payload.role || !payload.email) return null;
    const role = String(payload.role);
    if (role !== "admin" && role !== "teacher" && role !== "student") return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      role,
      fullName: String(payload.fullName || payload.email),
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<
  (SessionPayload & {
    teacherId?: string;
    studentId?: string;
    avatarUrl?: string | null;
  }) | null
> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  await ensureDatabaseReady();

  // Always verify user status & live role from database (never trust client token alone)
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      role: users.role,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, decoded.userId))
    .limit(1);

  if (!user || user.status !== "active") return null;

  const [profile] = await db
    .select({ fullName: profiles.fullName, avatarUrl: profiles.avatarUrl })
    .from(profiles)
    .where(eq(profiles.userId, user.id))
    .limit(1);

  let teacherId: string | undefined;
  let studentId: string | undefined;

  if (user.role === "teacher") {
    const [t] = await db
      .select({ id: teachers.id })
      .from(teachers)
      .where(eq(teachers.userId, user.id))
      .limit(1);
    teacherId = t?.id;
  } else if (user.role === "student") {
    const [s] = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.userId, user.id))
      .limit(1);
    studentId = s?.id;
  }

  return {
    userId: user.id,
    email: user.email,
    role: user.role as UserRole,
    fullName: profile?.fullName || decoded.fullName,
    avatarUrl: profile?.avatarUrl ?? null,
    teacherId,
    studentId,
  };
}

export async function requireAuth(allowedRoles?: UserRole[]) {
  const session = await getSessionUser();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw new AuthError("You do not have permission to perform this action", 403);
  }
  return session;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

// Simple sliding-window rate limiter for auth & public forms
const rateStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const current = rateStore.get(key);
  if (!current || current.resetAt <= now) {
    rateStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) {
    return false;
  }
  current.count += 1;
  return true;
}
