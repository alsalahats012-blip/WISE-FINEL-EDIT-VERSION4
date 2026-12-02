import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { normalizeEmail } from "@/lib/identity.mjs";

const SESSION_COOKIE = "tpt_session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const VALID_ROLES = ["admin", "teacher", "student", "parent"] as const;

export type UserRole = (typeof VALID_ROLES)[number];

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string | null;
};

function isUserRole(role: string): role is UserRole {
  return VALID_ROLES.some((validRole) => validRole === role);
}

function profileMatchesRole(user: {
  role: string;
  staffProfile: { id: string } | null;
  studentProfile: { id: string } | null;
  parentProfile: { id: string } | null;
}): user is typeof user & { role: UserRole } {
  if (!isUserRole(user.role)) return false;

  const profileCount = Number(!!user.staffProfile) +
    Number(!!user.studentProfile) +
    Number(!!user.parentProfile);

  switch (user.role) {
    case "admin":
      return profileCount === 0;
    case "teacher":
      return !!user.staffProfile && !user.studentProfile && !user.parentProfile;
    case "student":
      return !!user.studentProfile && !user.staffProfile && !user.parentProfile;
    case "parent":
      return !!user.parentProfile && !user.staffProfile && !user.studentProfile;
  }
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(
  userId: string
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await db.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const tokenHash = hashSessionToken(token);

  try {
    const session = await db.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            avatar: true,
            active: true,
            staffProfile: { select: { id: true } },
            studentProfile: { select: { id: true } },
            parentProfile: { select: { id: true } },
          },
        },
      },
    });

    if (!session) {
      return null;
    }

    if (session.expiresAt <= new Date() || !session.user.active ||
        !profileMatchesRole(session.user)) {
      await db.session.delete({ where: { tokenHash } });
      return null;
    }

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      avatar: session.user.avatar,
    };
  } catch {
    console.error("[auth] Session validation failed.");
    return null;
  }
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<SessionUser> {
  const session = await requireSession();
  if (!allowedRoles.includes(session.role)) redirect("/unauthorized");
  return session;
}

export async function signIn(
  email: string,
  password: string,
  requestedRole: string
): Promise<{ success: boolean; error?: string }> {
  const normalizedEmail = normalizeEmail(email);
  const genericError = "Invalid email, password, or portal.";
  if (!normalizedEmail || !password || !isUserRole(requestedRole)) {
    return { success: false, error: genericError };
  }

  let tokenHash: string | null = null;
  try {
    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        staffProfile: { select: { id: true } },
        studentProfile: { select: { id: true } },
        parentProfile: { select: { id: true } },
      },
    });

    if (!user || !(await verifyPassword(password, user.passwordHash)) ||
        !user.active || user.role !== requestedRole ||
        !profileMatchesRole(user)) {
      return { success: false, error: genericError };
    }

    const session = await createSession(user.id);
    tokenHash = hashSessionToken(session.token);
    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    await setSessionCookie(session.token, session.expiresAt);
    return { success: true };
  } catch {
    if (tokenHash) {
      await db.session.deleteMany({ where: { tokenHash } }).catch(() => {
        console.error("[auth] Failed to remove an incomplete session.");
      });
    }
    console.error("[auth] Sign-in failed.");
    return { success: false, error: "Unable to sign in temporarily. Please try again." };
  }
}

export async function signOut(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  try {
    if (token) {
      await db.session.deleteMany({
        where: { tokenHash: hashSessionToken(token) },
      });
    }
  } catch {
    console.error("[auth] Failed to invalidate the current session.");
    throw new Error("Unable to sign out. Please try again.");
  } finally {
    cookieStore.delete(SESSION_COOKIE);
  }
}
