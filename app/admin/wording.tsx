import { labelFor, wordingParts } from "@/standard/presentation.mjs";

export default function Wording({ original, text, disabled, onChange }: {
  original: string; text: string; disabled: boolean; onChange: (text: string) => void;
}) {
  const parts = wordingParts(text);
  const initial = wordingParts(original);
  if (initial.length === 1) return <textarea id="wording" value={text} disabled={disabled}
    maxLength={12000} onChange={e => onChange(e.target.value)} />;
  return <div className="wording-sections" role="group" aria-label="Clause wording">
    <p className="muted">Edit the wording in each box. Field and variation labels stay fixed.</p>
    {parts.map((part, i) => {
      if (i % 2) {
        const label = labelFor(part);
        return label ? <span key={i}>{label}</span> : null;
      }
      if (!initial[i]?.trim() && !part.trim()) return null;
      return <textarea key={i} aria-label={"Wording section " + (1 + i / 2)} disabled={disabled}
        rows={Math.min(16, Math.ceil(part.length / 65) + part.split("\n").length)}
        value={part} maxLength={12000 - text.length + part.length}
        onChange={e => {
          if (/[«»]/.test(e.target.value)) return;
          const updated = parts.slice();
          updated[i] = e.target.value;
          onChange(updated.join(""));
        }} />;
    })}
  </div>;
}
