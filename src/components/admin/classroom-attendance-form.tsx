"use client";

import { useMemo, useState, useActionState } from "react";
import { Users, Search, CheckCircle2 } from "lucide-react";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocale } from "@/lib/i18n/locale-provider";
import { logClassroomEngagement, type ClassroomLogState } from "@/app/admin/classroom-log/actions";
import type { RosterStudent } from "@/lib/queries/classroom";

const initialState: ClassroomLogState = {};

export function ClassroomAttendanceForm({
  classLevel,
  block,
  defaultDate,
  roster,
}: {
  classLevel: string;
  block: string;
  defaultDate: string;
  roster: RosterStudent[];
}) {
  const { t } = useLocale();
  const [state, formAction, pending] = useActionState(logClassroomEngagement, initialState);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(roster.map((s) => s.id)));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter((s) => s.name.toLowerCase().includes(q) || (s.school ?? "").toLowerCase().includes(q));
  }, [roster, query]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function selectAllFiltered() {
    setSelected((prev) => new Set([...prev, ...filtered.map((s) => s.id)]));
  }
  function clearFiltered() {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const s of filtered) next.delete(s.id);
      return next;
    });
  }

  if (state.successCount !== undefined) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-foreground">
          {t("admin.classroomLog.form.success", { count: state.successCount })}
        </p>
        <Button asChild variant="outline" className="mt-4">
          <a href="/admin/classroom-log">{t("admin.classroomLog.form.logAnother")}</a>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="classLevel" value={classLevel} />
      <input type="hidden" name="block" value={block} />
      {/* Submit the full selection, including students hidden by the search filter. */}
      {[...selected].map((id) => (
        <input key={id} type="hidden" name="studentIds" value={id} />
      ))}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="date">{t("admin.classroomLog.form.date")}</Label>
          <Input id="date" name="date" type="date" defaultValue={defaultDate} max={defaultDate} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="note">{t("admin.classroomLog.form.note")}</Label>
          <Input id="note" name="note" maxLength={200} placeholder={t("admin.classroomLog.form.notePlaceholder")} />
        </div>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("admin.classroomLog.form.search")}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{t("admin.classroomLog.form.selected", { count: selected.size })}</span>
            <button type="button" onClick={selectAllFiltered} className="rounded-[var(--radius-sm)] border border-border px-2 py-1 text-xs hover:bg-surface-muted">
              {t("admin.classroomLog.form.selectAll")}
            </button>
            <button type="button" onClick={clearFiltered} className="rounded-[var(--radius-sm)] border border-border px-2 py-1 text-xs hover:bg-surface-muted">
              {t("admin.classroomLog.form.clear")}
            </button>
          </div>
        </div>

        <div className="max-h-80 space-y-1 overflow-y-auto rounded-[var(--radius-md)] border border-border p-2">
          {filtered.map((s) => (
            <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-sm hover:bg-surface-muted">
              <Checkbox checked={selected.has(s.id)} onChange={() => toggle(s.id)} />
              <span className="font-medium text-foreground">{s.name}</span>
              {s.school && <span className="truncate text-xs text-muted-foreground">· {s.school}</span>}
            </label>
          ))}
        </div>
      </div>

      {state.error && <p role="alert" className="text-sm text-[var(--color-section-examdates)]">{state.error}</p>}

      <Button type="submit" size="lg" disabled={pending || selected.size === 0}>
        <Users className="h-4 w-4" aria-hidden="true" />
        {pending ? t("admin.classroomLog.form.saving") : t("admin.classroomLog.form.submit", { count: selected.size })}
      </Button>
    </form>
  );
}
