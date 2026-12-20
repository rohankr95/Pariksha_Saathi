"use client";

import Link from "next/link";
import { LogIn, UserPlus, X, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/locale-provider";

/**
 * Blocking "please sign in" prompt used to convert guests into logged-in
 * students (lecture free-watch limit, notes download). When `dismissible` is
 * false it cannot be closed — the user must sign in or sign up.
 */
export function SignInGateModal({
  title,
  message,
  callbackPath,
  dismissible = false,
  onClose,
}: {
  title: string;
  message: string;
  callbackPath: string;
  dismissible?: boolean;
  onClose?: () => void;
}) {
  const { t } = useLocale();
  const loginHref = `/login?callbackUrl=${encodeURIComponent(callbackPath)}`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={dismissible ? onClose : undefined}
        aria-hidden="true"
      />
      <div className="relative w-full max-w-sm rounded-[var(--radius-lg)] border border-border bg-surface p-6 text-center shadow-[var(--shadow-card-hover)]">
        {dismissible && onClose && (
          <button
            onClick={onClose}
            aria-label={t("gate.dismiss")}
            className="absolute right-3 top-3 rounded-full p-1 text-muted-foreground hover:bg-surface-muted"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lock className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-sans text-lg font-bold text-foreground">{title}</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">{message}</p>

        <div className="mt-5 flex flex-col gap-2">
          <Button asChild size="lg">
            <Link href={loginHref}>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {t("gate.signIn")}
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/register">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {t("gate.signUp")}
            </Link>
          </Button>
          {dismissible && onClose && (
            <button onClick={onClose} className="mt-1 text-xs font-medium text-muted-foreground hover:text-foreground">
              {t("gate.dismiss")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
