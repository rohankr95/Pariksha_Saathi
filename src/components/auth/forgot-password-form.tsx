"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { BlockSelect } from "@/components/account/block-select";
import { useLocale } from "@/lib/i18n/locale-provider";
import { resetPasswordWithIdentity, type ForgotState } from "@/app/forgot-password/actions";

const initialState: ForgotState = {};

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordWithIdentity, initialState);
  const { t } = useLocale();
  const v = state.values;

  if (state.success) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-foreground">{t("auth.forgot.success")}</p>
        <Button asChild size="lg" className="mt-4">
          <Link href="/login">{t("auth.forgot.backToLogin")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <p className="flex items-start gap-2 rounded-[var(--radius-md)] bg-surface-muted px-3 py-2.5 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {t("auth.forgot.verifyHint")}
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="mobile">{t("auth.mobile")}</Label>
        <Input id="mobile" name="mobile" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} defaultValue={v?.mobile} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="name">{t("auth.name")}</Label>
        <Input id="name" name="name" required defaultValue={v?.name} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="classLevel">{t("auth.classLevel")}</Label>
          <Select id="classLevel" name="classLevel" required defaultValue={v?.classLevel || "CLASS_10"}>
            <option value="CLASS_9">9</option>
            <option value="CLASS_10">10</option>
            <option value="CLASS_11">11</option>
            <option value="CLASS_12">12</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="block">{t("auth.block")}</Label>
          <BlockSelect defaultValue={v?.block} required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="school">{t("auth.school")}</Label>
        <Input id="school" name="school" required defaultValue={v?.school} />
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">{t("auth.forgot.newPassword")}</Label>
          <Input id="password" name="password" type="password" required minLength={6} autoComplete="new-password" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">{t("auth.forgot.confirmPassword")}</Label>
          <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={6} autoComplete="new-password" />
        </div>
      </div>

      {state.error && (
        <p role="alert" className="rounded-[var(--radius-md)] bg-[color-mix(in_srgb,var(--color-section-examdates)_15%,transparent)] px-3 py-2 text-sm text-[var(--color-section-examdates)]">
          {state.error}
        </p>
      )}

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? t("auth.forgot.submitting") : t("auth.forgot.submit")}
      </Button>
    </form>
  );
}
