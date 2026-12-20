"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { SignInGateModal } from "@/components/auth/sign-in-gate-modal";
import { useLocale } from "@/lib/i18n/locale-provider";

/**
 * Preview + Download controls for a note. Logged-in users get the real links;
 * a guest gets a sign-in prompt for either action — browsing the list stays
 * free, but opening/downloading a file pushes registration as a student.
 */
export function NoteActions({ noteId, fileUrl, isLoggedIn }: { noteId: string; fileUrl: string; isLoggedIn: boolean }) {
  const { t } = useLocale();
  const [showGate, setShowGate] = useState(false);

  return (
    <div className="flex items-center gap-3">
      {isLoggedIn ? (
        <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-primary hover:underline">
          {t("notes.public.preview")}
        </a>
      ) : (
        <button type="button" onClick={() => setShowGate(true)} className="text-xs font-medium text-primary hover:underline">
          {t("notes.public.preview")}
        </button>
      )}

      {isLoggedIn ? (
        <a
          href={`/notes/${noteId}/download`}
          className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110"
        >
          <Download className="h-3.5 w-3.5" /> {t("notes.public.download")}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setShowGate(true)}
          className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:brightness-110"
        >
          <Download className="h-3.5 w-3.5" /> {t("notes.public.download")}
        </button>
      )}

      {showGate && (
        <SignInGateModal
          title={t("gate.notesTitle")}
          message={t("gate.notesMessage")}
          callbackPath="/notes"
          dismissible
          onClose={() => setShowGate(false)}
        />
      )}
    </div>
  );
}
