"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { BLOCK_VALUES } from "@/lib/blocks";
import { getT } from "@/lib/i18n/server";

const schema = z
  .object({
    mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "invalid"),
    name: z.string().trim().min(1, "invalid"),
    classLevel: z.enum(["CLASS_9", "CLASS_10", "CLASS_11", "CLASS_12"]),
    block: z.enum(BLOCK_VALUES),
    school: z.string().trim().min(1, "invalid"),
    password: z.string().min(6, "weak").max(100),
    confirmPassword: z.string().min(1),
  })
  .refine((d) => d.password === d.confirmPassword, { message: "mismatch", path: ["confirmPassword"] });

export type ForgotValues = { mobile: string; name: string; classLevel: string; block: string; school: string };
export type ForgotState = { error?: string; success?: boolean; values?: ForgotValues };

// Lightweight per-mobile throttle (single-container deployment). Stops someone
// from brute-forcing the identity check; resets when the process restarts.
const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 6;
function rateLimited(key: string): boolean {
  const now = Date.now();
  const e = attempts.get(key);
  if (!e || now - e.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: now });
    return false;
  }
  e.count += 1;
  return e.count > MAX_ATTEMPTS;
}

const norm = (s: string) => s.trim().toLowerCase();

export async function resetPasswordWithIdentity(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const t = await getT();

  const raw = {
    mobile: String(formData.get("mobile") ?? "").trim(),
    name: String(formData.get("name") ?? "").trim(),
    classLevel: String(formData.get("classLevel") ?? ""),
    block: String(formData.get("block") ?? ""),
    school: String(formData.get("school") ?? "").trim(),
  };
  const values: ForgotValues = raw;

  const parsed = schema.safeParse({
    ...raw,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const key = issue?.message === "mismatch" ? "mismatch" : issue?.message === "weak" ? "weak" : "invalid";
    return { error: t(`auth.forgot.errors.${key}`), values };
  }
  const data = parsed.data;

  if (rateLimited(data.mobile)) {
    return { error: t("auth.forgot.errors.tooMany"), values };
  }

  // Identity check: a student proves it's them by matching the details they
  // registered with — no OTP/email needed. All must match.
  const student = await prisma.user.findFirst({ where: { mobile: data.mobile, role: "STUDENT" } });
  const matches =
    student &&
    norm(student.name) === norm(data.name) &&
    student.classLevel === data.classLevel &&
    student.block === data.block &&
    norm(student.school ?? "") === norm(data.school);

  if (!student || !matches) {
    return { error: t("auth.forgot.errors.noMatch"), values };
  }

  const passwordHash = await bcrypt.hash(data.password, 12);
  await prisma.user.update({ where: { id: student.id }, data: { passwordHash } });
  attempts.delete(data.mobile);

  return { success: true };
}
