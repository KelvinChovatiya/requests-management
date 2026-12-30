import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { User, UserRole } from "@/types";

const COOKIE_NAME = "demo_session";
const SESSION_DURATION = 60 * 60 * 8; // 8 hours in seconds
const HEX_PATTERN = /^[0-9a-f]+$/i;

// Fixed demo identities. Demo role switching is strictly for local
// evaluation and is NOT production authentication.
const demoUsers: Record<UserRole, User> = {
  Creator: {
    id: "user-creator-1",
    role: "Creator",
  },
  Reviewer: {
    id: "user-reviewer-1",
    role: "Reviewer",
  },
};

function getSecret(): string {
  const secret = process.env.DEMO_SESSION_SECRET;

  if (!secret || secret.length < 16) {
    throw new Error(
      "DEMO_SESSION_SECRET must be set to a string of at least 16 characters."
    );
  }

  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("hex");
}

export function getDemoUserByRole(role: UserRole): User {
  return demoUsers[role];
}

export function createSessionToken(role: UserRole): string {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;
  const payload = `${role}.${expiresAt}`;

  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string): User | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [role, expiry, signature] = parts;

  if (
    (role !== "Creator" && role !== "Reviewer") ||
    !/^\d+$/.test(expiry) ||
    !HEX_PATTERN.test(signature)
  ) {
    return null;
  }

  const payload = `${role}.${expiry}`;
  const expectedSignature = sign(payload);

  const actual = Buffer.from(signature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");

  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  if (Number(expiry) <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  return demoUsers[role];
}

export function getSessionCookieOptions() {
  return {
    name: COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION,
  };
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export { COOKIE_NAME, SESSION_DURATION };
