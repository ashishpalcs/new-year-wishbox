"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminCookieValue, adminKeyConfigured, verifyAdminKey } from "@/lib/admin-auth";
import { allowed } from "@/lib/rate-limit";

export type AdminLoginState = { error?: string };

export async function adminSignIn(_: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  if (!adminKeyConfigured()) {
    return { error: "ADMIN_KEY is not set in environment variables (at least 6 characters)." };
  }
  const key = String(formData.get("key") ?? "");
  if (!key.trim()) {
    return { error: "Enter your admin key." };
  }
  if (!verifyAdminKey(key)) {
    const ok = await allowed("code", "admin");
    return { error: ok ? "That admin key is not right." : "Too many attempts. Try again in 15 minutes." };
  }
  (await cookies()).set(ADMIN_COOKIE, adminCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  revalidatePath("/admin");
  return {};
}

export async function adminSignOut() {
  (await cookies()).delete(ADMIN_COOKIE);
  revalidatePath("/admin");
}
