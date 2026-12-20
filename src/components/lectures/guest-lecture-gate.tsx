"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SignInGateModal } from "@/components/auth/sign-in-gate-modal";
import { useLocale } from "@/lib/i18n/locale-provider";

// Free preview for not-logged-in viewers, counted across lectures in this
// browser so a reload or a new lecture doesn't reset it.
const FREE_SECONDS = 1 * 60;
const STORAGE_KEY = "ps_guest_lec_seconds";

function readSeconds(): number {
  try {
    return Math.max(0, parseInt(localStorage.getItem(STORAGE_KEY) ?? "0", 10) || 0);
  } catch {
    return 0;
  }
}

/** Stops the embedded player by unloading its iframe (reliable across browsers). */
function stopPlayer(iframeId: string) {
  const el = document.getElementById(iframeId);
  if (el instanceof HTMLIFrameElement) el.src = "about:blank";
}

/**
 * Gives a guest a few free minutes on lecture pages, then blocks the player and
 * shows a non-dismissible sign-in prompt — the nudge to register as a student.
 * Rendered only for not-logged-in visitors; a signed-in student never sees it.
 */
export function GuestLectureGate({ iframeId }: { iframeId: string }) {
  const [gated, setGated] = useState(false);
  const { t } = useLocale();
  const pathname = usePathname();
  const secondsRef = useRef(0);

  useEffect(() => {
    secondsRef.current = readSeconds();
    if (secondsRef.current >= FREE_SECONDS) {
      stopPlayer(iframeId);
      setGated(true);
      return;
    }

    const tick = setInterval(() => {
      if (document.visibilityState !== "visible") return; // don't burn the budget on a backgrounded tab
      secondsRef.current += 1;
      try {
        localStorage.setItem(STORAGE_KEY, String(secondsRef.current));
      } catch {
        /* ignore */
      }
      if (secondsRef.current >= FREE_SECONDS) {
        clearInterval(tick);
        stopPlayer(iframeId);
        setGated(true);
      }
    }, 1000);

    return () => clearInterval(tick);
  }, [iframeId]);

  if (!gated) return null;
  return (
    <SignInGateModal
      title={t("gate.lectureTitle")}
      message={t("gate.lectureMessage")}
      callbackPath={pathname}
    />
  );
}
