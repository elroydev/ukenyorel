"use client";

export function AppToast({ message, tone = "info", onDismiss }: { message: string; tone?: "info" | "success" | "error"; onDismiss?: () => void }) {
  return <div className={`app-toast app-toast-${tone}`} role={tone === "error" ? "alert" : "status"}><span className="app-toast-mark">{tone === "success" ? "✓" : tone === "error" ? "!" : "i"}</span><span>{message}</span>{onDismiss && <button type="button" onClick={onDismiss} aria-label="Dismiss notification">×</button>}</div>;
}
