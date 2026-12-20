"use server";

import { randomUUID } from "crypto";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { ClassLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-role";
import { logAudit } from "@/lib/audit";
import { isBlockValue } from "@/lib/blocks";
import { getClassStudentIds } from "@/lib/queries/classroom";
import { getT } from "@/lib/i18n/server";

const schema = z.object({
  classLevel: z.enum(["CLASS_9", "CLASS_10", "CLASS_11", "CLASS_12"]),
  block: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(200).optional(),
  studentIds: z.array(z.string()).min(1),
});

export type ClassroomLogState = { error?: string; successCount?: number };

export async function logClassroomEngagement(_prev: ClassroomLogState, formData: FormData): Promise<ClassroomLogState> {
  const t = await getT();
  const session = await requireRole(["TEACHER", "SUPER_ADMIN"]);

  const parsed = schema.safeParse({
    classLevel: formData.get("classLevel"),
    block: formData.get("block") || undefined,
    date: formData.get("date"),
    note: formData.get("note") || undefined,
    studentIds: formData.getAll("studentIds").map(String),
  });
  if (!parsed.success) return { error: t("admin.classroomLog.errors.invalid") };
  const data = parsed.data;

  // Date must be a real recent day, never the future, and not absurdly old.
  const day = new Date(`${data.date}T06:30:00.000Z`); // ~noon IST
  const now = Date.now();
  if (day.getTime() > now + 24 * 3600 * 1000) return { error: t("admin.classroomLog.errors.futureDate") };
  if (day.getTime() < now - 90 * 24 * 3600 * 1000) return { error: t("admin.classroomLog.errors.oldDate") };

  const block = data.block && isBlockValue(data.block) ? data.block : null;

  // Only accept ids that are genuinely students in this class (+block).
  const valid = await getClassStudentIds(data.classLevel as ClassLevel, block ?? undefined);
  const studentIds = [...new Set(data.studentIds)].filter((id) => valid.has(id));
  if (studentIds.length === 0) return { error: t("admin.classroomLog.errors.noStudents") };

  const batchId = randomUUID();
  await prisma.classroomEngagement.createMany({
    data: studentIds.map((studentId) => ({
      batchId,
      studentId,
      teacherId: session.user.id,
      classLevel: data.classLevel as ClassLevel,
      block,
      date: day,
      note: data.note || null,
    })),
  });

  await logAudit({
    userId: session.user.id,
    action: "CREATE",
    entity: "ClassroomEngagement",
    entityId: batchId,
    meta: { classLevel: data.classLevel, block, date: data.date, students: studentIds.length },
  });

  revalidatePath("/admin/classroom-log");
  revalidatePath("/admin/analytics");
  return { successCount: studentIds.length };
}
