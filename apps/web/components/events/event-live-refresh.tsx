"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_INTERVAL_MS = 30_000;

function isInteractiveElement(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) {
    return false;
  }

  const tagName = element.tagName;

  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    tagName === "BUTTON" ||
    element.isContentEditable
  );
}

/**
 * Keeps live inventory and pricing reasonably fresh while the detail page is open.
 */
export function EventLiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    const refresh = (): void => {
      if (document.visibilityState !== "visible") {
        return;
      }

      if (isInteractiveElement(document.activeElement)) {
        return;
      }

      router.refresh();
    };

    const intervalId = window.setInterval(refresh, REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [router]);

  return (
    <p className="text-sm text-black/55">
      Live pricing and inventory refresh every 30 seconds while this page is open.
    </p>
  );
}
