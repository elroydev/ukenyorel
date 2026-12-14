"use client";

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", onConfirm, onCancel }: { title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  return <div className="app-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel(); }}><section className="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="app-dialog-title"><p className="music-eyebrow">Confirmation required</p><h2 id="app-dialog-title">{title}</h2><p>{message}</p><div className="app-dialog-actions"><button type="button" className="music-button music-button-ghost" onClick={onCancel}>Cancel</button><button type="button" className="music-button" onClick={onConfirm}>{confirmLabel}</button></div></section></div>;
}
