"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { SignInGateModal } from "@/components/auth/sign-in-gate-modal";
import { useLocale } from "@/lib/i18n/locale-provider";

const BTN =
  "flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110";

/**
 * Download control for a note. Logged-in users download directly; a guest is
 * shown a sign-in prompt instead, to push registration as a student.
 */
export function NoteDownloadButton({ noteId, isLoggedIn }: { noteId: string; isLoggedIn: boolean }) {
  const { t } = useLocale();
  const [showGate, setShowGate] = useState(false);

  if (isLoggedIn) {
    return (
      <a href={`/notes/${noteId}/download`} className={BTN}>
        <Download className="h-3.5 w-3.5" /> {t("notes.public.download")}
      </a>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setShowGate(true)} className={BTN}>
        <Download className="h-3.5 w-3.5" /> {t("notes.public.download")}
      </button>
      {showGate && (
        <SignInGateModal
          title={t("gate.notesTitle")}
          message={t("gate.notesMessage")}
          callbackPath="/notes"
          dismissible
          onClose={() => setShowGate(false)}
        />
      )}
    </>
  );
}
