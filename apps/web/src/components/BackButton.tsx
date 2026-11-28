import { useNavigate } from "react-router-dom";

type BackButtonProps = {
  /** Used when the tab has no in-app history (e.g. opened in a new tab). */
  fallbackTo?: string;
  className?: string;
};

/**
 * Goes to the previous page in history. Falls back to a safe route when
 * there is nothing to go back to.
 */
export function BackButton({
  fallbackTo = "/",
  className = "flex min-h-11 items-center rounded-md border border-[var(--shell-border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)]",
}: BackButtonProps) {
  const navigate = useNavigate();

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      void navigate(-1);
      return;
    }
    void navigate(fallbackTo);
  }

  return (
    <button type="button" onClick={goBack} className={className}>
      ← Back
    </button>
  );
}
