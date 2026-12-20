"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface LoginActionState {
  error: string | null;
}

function getSafeRedirectPath(rawNext: FormDataEntryValue | null): string {
  if (typeof rawNext !== "string") return "/admin";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/admin";
  }

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") {
      return "/admin";
    }
    const { pathname, search } = parsed;
    if (
      pathname === "/admin" ||
      (pathname.startsWith("/admin/") && pathname !== "/admin/login") ||
      pathname === "/preview" ||
      pathname.startsWith("/preview/")
    ) {
      return `${pathname}${search}`;
    }
  } catch {
    return "/admin";
  }

  return "/admin";
}

export async function signInAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const emailValue = formData.get("email");
  const passwordValue = formData.get("password");
  const nextPath = getSafeRedirectPath(formData.get("next"));

  const email = typeof emailValue === "string" ? emailValue.trim() : "";
  const password = typeof passwordValue === "string" ? passwordValue : "";

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError || !data.user) {
    return { error: "Invalid email or password." };
  }

  const { data: isOwner, error: ownerError } = await supabase.rpc(
    "is_portfolio_owner"
  );

  if (ownerError || isOwner !== true) {
    await supabase.auth.signOut();
    return { error: "This account is not authorized for administrator access." };
  }

  redirect(nextPath);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
