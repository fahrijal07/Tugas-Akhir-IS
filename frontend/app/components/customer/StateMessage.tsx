"use client";

import { AlertTriangle, PackageSearch, RefreshCw } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";

export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="cp-state">
      <PackageSearch size={40} aria-hidden="true" />
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({ kind, onRetry }: { kind: "network" | "load"; onRetry: () => void }) {
  const { t } = usePrefs();
  return (
    <div className="cp-state cp-state-error" role="alert">
      <AlertTriangle size={40} aria-hidden="true" />
      <p>{kind === "network" ? t.errNetwork : t.errLoad}</p>
      <button type="button" className="cp-btn cp-btn-primary" onClick={onRetry}>
        <RefreshCw size={16} /> {t.retry}
      </button>
    </div>
  );
}
