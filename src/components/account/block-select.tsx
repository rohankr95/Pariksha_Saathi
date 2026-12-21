"use client";

import { Select } from "@/components/ui/select";
import { BLOCKS } from "@/lib/blocks";
import { useLocale } from "@/lib/i18n/locale-provider";

export function BlockSelect({
  id = "block",
  name = "block",
  defaultValue,
  required,
  value,
  onChange,
}: {
  id?: string;
  name?: string;
  defaultValue?: string | null;
  required?: boolean;
  /** Pass value + onChange to drive it as a controlled select (e.g. to filter a school list). */
  value?: string;
  onChange?: (value: string) => void;
}) {
  const { t, locale } = useLocale();
  const known = BLOCKS.some((b) => b.value === defaultValue);
  const controlled = value !== undefined;
  return (
    <Select
      id={id}
      name={name}
      required={required}
      {...(controlled
        ? { value, onChange: (e) => onChange?.(e.target.value) }
        : { defaultValue: known ? (defaultValue as string) : "" })}
    >
      <option value="" disabled>
        {t("auth.blockPlaceholder")}
      </option>
      {BLOCKS.map((b) => (
        <option key={b.value} value={b.value}>
          {locale === "en" ? b.en : b.value}
        </option>
      ))}
    </Select>
  );
}
