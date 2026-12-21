"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { schoolsForBlock, isCanonicalSchool } from "@/lib/schools";
import { useLocale } from "@/lib/i18n/locale-provider";

const OTHER = "__other__";

/**
 * School picker filtered by the currently selected block. Submits the chosen
 * canonical name under `name` ("school" by default). If the student's school
 * isn't listed, they pick "My school is not listed" and type it in a text box,
 * so no one is ever blocked — but everyone else lands on a uniform spelling.
 */
export function SchoolSelect({
  block,
  defaultValue,
  name = "school",
  id = "school",
  required,
}: {
  block: string;
  defaultValue?: string | null;
  name?: string;
  id?: string;
  required?: boolean;
}) {
  const { t, locale } = useLocale();
  const schools = useMemo(() => schoolsForBlock(block, locale), [block, locale]);

  // Start in "other" (free-text) mode if we were given a school that isn't a
  // canonical one (e.g. an existing profile typed before this list existed).
  const startsOther = !!defaultValue && !isCanonicalSchool(defaultValue);
  const [choice, setChoice] = useState<string>(
    startsOther ? OTHER : (defaultValue ?? "")
  );
  const [otherText, setOtherText] = useState<string>(startsOther ? (defaultValue as string) : "");

  // When the block changes, a school picked for the previous block no longer
  // belongs to the list — show the placeholder so the student reselects (we
  // derive this instead of resetting state in an effect). Free-text ("other")
  // is kept across block changes.
  const selectValue =
    choice === OTHER || schools.some((s) => s.hi === choice) ? choice : "";

  const isOther = selectValue === OTHER;
  const disabled = !block;

  return (
    <div className="space-y-2">
      <Select
        id={id}
        // Only the dropdown carries the field name while a listed school is
        // chosen; in "other" mode the text input below owns the name instead.
        name={isOther ? undefined : name}
        required={required && !isOther}
        disabled={disabled}
        value={selectValue}
        onChange={(e) => setChoice(e.target.value)}
      >
        <option value="" disabled>
          {disabled ? t("auth.schoolSelectBlockFirst") : t("auth.schoolPlaceholder")}
        </option>
        {schools.map((s) => (
          <option key={s.hi} value={s.hi}>
            {locale === "en" ? s.en : s.hi}
          </option>
        ))}
        <option value={OTHER}>{t("auth.schoolOther")}</option>
      </Select>

      {isOther && (
        <Input
          name={name}
          required={required}
          value={otherText}
          onChange={(e) => setOtherText(e.target.value)}
          placeholder={t("auth.schoolOtherPlaceholder")}
          aria-label={t("auth.school")}
        />
      )}
    </div>
  );
}
