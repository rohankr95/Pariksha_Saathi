import { Users, Info } from "lucide-react";
import type { ClassLevel } from "@prisma/client";
import { requireRole } from "@/lib/require-role";
import { getT, getServerLocale } from "@/lib/i18n/server";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ClassroomAttendanceForm } from "@/components/admin/classroom-attendance-form";
import { BLOCKS, blockLabel } from "@/lib/blocks";
import { CLASS_LEVEL_LABEL } from "@/lib/queries/curriculum";
import { getClassRoster, getRecentClassroomSessions } from "@/lib/queries/classroom";

const CLASS_LEVELS: ClassLevel[] = ["CLASS_9", "CLASS_10", "CLASS_11", "CLASS_12"];

function istToday(): string {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10);
}
function formatDate(d: Date, locale: "hi" | "en") {
  return new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(d);
}

export default async function ClassroomLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireRole(["TEACHER", "SUPER_ADMIN"]);
  const t = await getT();
  const locale = await getServerLocale();
  const sp = await searchParams;

  const classLevel = CLASS_LEVELS.includes(sp.classLevel as ClassLevel) ? (sp.classLevel as ClassLevel) : undefined;
  const block = sp.block || undefined;

  const [roster, sessions] = await Promise.all([
    classLevel ? getClassRoster(classLevel, block) : Promise.resolve([]),
    getRecentClassroomSessions(30),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-sans text-2xl font-bold text-foreground">{t("admin.classroomLog.title")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("admin.classroomLog.subtitle")}</p>

      <p className="mt-4 flex items-start gap-2 rounded-[var(--radius-md)] bg-surface-muted px-3 py-2.5 text-sm text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {t("admin.classroomLog.help")}
      </p>

      {/* Pick class + block */}
      <Card className="mt-5 p-5">
        <form className="flex flex-wrap items-end gap-3" action="/admin/classroom-log">
          <div className="space-y-1.5">
            <label htmlFor="classLevel" className="text-sm font-medium">{t("admin.classroomLog.filter.class")}</label>
            <Select id="classLevel" name="classLevel" defaultValue={classLevel ?? ""} required className="min-w-[130px]">
              <option value="" disabled>{t("admin.classroomLog.filter.pickClass")}</option>
              {CLASS_LEVELS.map((c) => (
                <option key={c} value={c}>{CLASS_LEVEL_LABEL[c]}</option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="block" className="text-sm font-medium">{t("admin.classroomLog.filter.block")}</label>
            <Select id="block" name="block" defaultValue={block ?? ""} className="min-w-[150px]">
              <option value="">{t("admin.classroomLog.filter.allBlocks")}</option>
              {BLOCKS.map((b) => (
                <option key={b.value} value={b.value}>{locale === "en" ? b.en : b.value}</option>
              ))}
            </Select>
          </div>
          <Button type="submit" variant="outline">{t("admin.classroomLog.filter.loadRoster")}</Button>
        </form>

        {classLevel && (
          <div className="mt-5 border-t border-border pt-5">
            <p className="mb-3 text-sm font-medium text-foreground">
              {CLASS_LEVEL_LABEL[classLevel]}
              {block ? ` · ${blockLabel(block, locale)}` : ""} — {t("admin.classroomLog.rosterCount", { count: roster.length })}
            </p>
            {roster.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("admin.classroomLog.form.emptyRoster")}</p>
            ) : (
              <ClassroomAttendanceForm
                classLevel={classLevel}
                block={block ?? ""}
                defaultDate={istToday()}
                roster={roster}
              />
            )}
          </div>
        )}
      </Card>

      {/* Recent logged sessions */}
      <section className="mt-8">
        <h2 className="mb-3 font-sans text-lg font-bold text-foreground">{t("admin.classroomLog.recent.heading")}</h2>
        {sessions.length === 0 ? (
          <EmptyState icon={Users} title={t("admin.classroomLog.recent.empty")} />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-lg)] border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted text-left text-xs text-muted-foreground">
                <tr>
                  <th className="p-3">{t("admin.classroomLog.recent.colDate")}</th>
                  <th className="p-3">{t("admin.classroomLog.recent.colClass")}</th>
                  <th className="p-3">{t("admin.classroomLog.recent.colBlock")}</th>
                  <th className="p-3 text-right">{t("admin.classroomLog.recent.colStudents")}</th>
                  <th className="p-3">{t("admin.classroomLog.recent.colNote")}</th>
                  <th className="p-3">{t("admin.classroomLog.recent.colBy")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sessions.map((s) => (
                  <tr key={s.batchId}>
                    <td className="whitespace-nowrap p-3">{formatDate(s.date, locale)}</td>
                    <td className="whitespace-nowrap p-3 font-medium">{CLASS_LEVEL_LABEL[s.classLevel]}</td>
                    <td className="whitespace-nowrap p-3 text-muted-foreground">{s.block ? blockLabel(s.block, locale) : "—"}</td>
                    <td className="p-3 text-right font-semibold tabular-nums">{s.students}</td>
                    <td className="max-w-[240px] truncate p-3 text-muted-foreground" title={s.note ?? undefined}>{s.note ?? "—"}</td>
                    <td className="whitespace-nowrap p-3 text-muted-foreground">{s.teacherName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
