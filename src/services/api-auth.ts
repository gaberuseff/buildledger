import type {Tables} from "../types/database.types";
import {supabase} from "./supabase";

export type UserProfile = Tables<"profiles">;

export interface LoginCredentials {
  email: string;
  password: string;
}

export async function loginWithEmail({
  email,
  password,
}: LoginCredentials): Promise<UserProfile> {
  const {data, error} = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    if (error?.message === "Invalid login credentials") {
      throw new Error("البريد الإلكتروني أو كلمة المرور غير صحيحة");
    }
    throw new Error(error?.message ?? "حدث خطأ أثناء تسجيل الدخول");
  }

  const {data: profile, error: profileError} = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    await supabase.auth.signOut();
    throw new Error("تم إيقاف هذا الحساب أو لم يتم تفعيله، تواصل مع الإدارة");
  }

  return profile;
}

export async function getCurrentAuthUser(): Promise<UserProfile | null> {
  const {
    data: {user},
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const {data: profile} = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return null;
  }

  return profile;
}

export async function logout(): Promise<void> {
  const {error} = await supabase.auth.signOut();
  if (error) {
    throw new Error("تعذر تسجيل الخروج، حاول مرة أخرى");
  }
}
