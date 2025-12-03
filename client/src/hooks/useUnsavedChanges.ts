/**
 * useUnsavedChanges Hook
 * Lightweight guard for unsaved workflows:
 * - Warns on browser/tab close or reload when there are unsaved changes.
 * - Provides a helper to confirm in-app navigations (for Cancel/Back buttons).
 */

import { useEffect, useCallback, useRef } from "react";

export interface UseUnsavedChangesOptions {
  /**
   * Whether the current form/workflow has unsaved changes.
   */
  isDirty: boolean;
  /**
   * Custom message shown in native browser dialogs (some browsers ignore this text).
   */
  message?: string;
}

export interface UseUnsavedChangesReturn {
  /**
   * Wrap in-app navigations (e.g. Cancel buttons) with a confirm dialog.
   * Returns true if navigation should proceed, false to abort.
   */
  confirmIfUnsaved: () => boolean;
}

export function useUnsavedChanges(options: UseUnsavedChangesOptions): UseUnsavedChangesReturn {
  const { isDirty, message = "You have unsaved changes. If you leave this page, your changes will be lost." } =
    options;

  const isDirtyRef = useRef(isDirty);
  isDirtyRef.current = isDirty;

  // Warn on browser/tab close or full page reload
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!isDirtyRef.current) return;
      event.preventDefault();
      // Most browsers ignore the custom message but it must be set for the prompt to appear
      event.returnValue = message;
      return message;
    };

    if (isDirty) {
      window.addEventListener("beforeunload", handleBeforeUnload);
    }

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isDirty, message]);

  // Helper for in-app navigations (e.g. Cancel buttons)
  const confirmIfUnsaved = useCallback((): boolean => {
    if (!isDirtyRef.current) return true;
    return window.confirm(message);
  }, [message]);

  return { confirmIfUnsaved };
}




