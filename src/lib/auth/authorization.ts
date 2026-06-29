import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { getSession, type SessionPayload } from "@/lib/session";
import type { Role } from "@/generated/prisma/client";

export type { Role };

/**
 * Check whether a role has permission.
 */
export function check(role: Role, allowed: Role[]): boolean {
  return allowed.includes(role);
}

/**
 * Page guard — redirects to /login if unauthorized.
 */
export async function requireRole(allowed: Role[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || !allowed.includes(session.role)) {
    redirect("/login");
  }
  return session;
}

export function requireFounder(): Promise<SessionPayload> {
  return requireRole(["FOUNDER"]);
}

export function requireAdmin(): Promise<SessionPayload> {
  return requireRole(["FOUNDER", "ADMIN"]);
}

/**
 * Server-action guard — throws if unauthorized.
 */
export async function assertRole(allowed: Role[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session || !allowed.includes(session.role)) {
    throw new Error("Unauthorized");
  }
  return session;
}

export function assertFounder(): Promise<SessionPayload> {
  return assertRole(["FOUNDER"]);
}

export function assertAdmin(): Promise<SessionPayload> {
  return assertRole(["FOUNDER", "ADMIN"]);
}

/**
 * API-route guard — returns a 403 NextResponse if unauthorized.
 * Callers should `return` the result of this function.
 */
export async function authorizeApi(allowed: Role[]): Promise<SessionPayload | NextResponse> {
  const session = await getSession();
  if (!session || !allowed.includes(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return session;
}

export function authorizeApiFounder(): Promise<SessionPayload | NextResponse> {
  return authorizeApi(["FOUNDER"]);
}

export function authorizeApiAdmin(): Promise<SessionPayload | NextResponse> {
  return authorizeApi(["FOUNDER", "ADMIN"]);
}
