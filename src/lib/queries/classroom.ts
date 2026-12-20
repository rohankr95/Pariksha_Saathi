import type { ClassLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isBlockValue } from "@/lib/blocks";

export type RosterStudent = { id: string; name: string; school: string | null };

/** Students in a class (optionally within a block), for the classroom attendance roster. */
export async function getClassRoster(classLevel: ClassLevel, block?: string): Promise<RosterStudent[]> {
  return prisma.user.findMany({
    where: {
      role: "STUDENT",
      isActive: true,
      classLevel,
      ...(block && isBlockValue(block) ? { block } : {}),
    },
    select: { id: true, name: true, school: true },
    orderBy: [{ school: "asc" }, { name: "asc" }],
  });
}

/** Ids of students who are genuinely in this class (+block) — used to validate a submission. */
export async function getClassStudentIds(classLevel: ClassLevel, block?: string): Promise<Set<string>> {
  const rows = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      classLevel,
      ...(block && isBlockValue(block) ? { block } : {}),
    },
    select: { id: true },
  });
  return new Set(rows.map((r) => r.id));
}

export type ClassroomSession = {
  batchId: string;
  date: Date;
  classLevel: ClassLevel;
  block: string | null;
  note: string | null;
  teacherName: string;
  students: number;
  createdAt: Date;
};

/** Recently logged classroom sessions (one entry per submission), newest first. */
export async function getRecentClassroomSessions(limit = 30): Promise<ClassroomSession[]> {
  const rows = await prisma.$queryRawUnsafe<
    {
      batchId: string;
      date: Date;
      classLevel: ClassLevel;
      block: string | null;
      note: string | null;
      teacherId: string;
      students: bigint;
      createdAt: Date;
    }[]
  >(
    `
    SELECT "batchId",
           MIN("date") AS date,
           MIN("classLevel"::text)::"ClassLevel" AS "classLevel",
           MIN("block") AS block,
           MIN("note") AS note,
           MIN("teacherId") AS "teacherId",
           COUNT(*) AS students,
           MIN("createdAt") AS "createdAt"
    FROM "ClassroomEngagement"
    GROUP BY "batchId"
    ORDER BY MIN("createdAt") DESC
    LIMIT $1
  `,
    limit
  );

  const teacherIds = [...new Set(rows.map((r) => r.teacherId))];
  const teachers = teacherIds.length
    ? await prisma.user.findMany({ where: { id: { in: teacherIds } }, select: { id: true, name: true } })
    : [];
  const nameById = new Map(teachers.map((t) => [t.id, t.name]));

  return rows.map((r) => ({
    batchId: r.batchId,
    date: r.date,
    classLevel: r.classLevel,
    block: r.block,
    note: r.note,
    teacherName: nameById.get(r.teacherId) ?? "—",
    students: Number(r.students),
    createdAt: r.createdAt,
  }));
}
