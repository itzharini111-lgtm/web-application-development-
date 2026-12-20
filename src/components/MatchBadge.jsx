import { Sparkles } from 'lucide-react';

export default function MatchBadge({ match }) {
  if (!match) return null;

  const tone =
    match.tier === 'exact'
      ? 'bg-brand-600 text-white border-brand-700'
      : match.tier === 'great'
        ? 'bg-brand-50 text-brand-800 border-brand-200'
        : match.tier === 'nearby'
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-surface-muted text-ink-secondary border-surface-border';

  const label =
    match.tier === 'exact'
      ? 'Top Match'
      : match.tier === 'great'
        ? 'Great Match'
        : match.tier === 'nearby'
          ? 'Nearby Match'
          : 'Partial';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold font-mono ${tone}`}
    >
      <Sparkles className="w-3 h-3" />
      {match.score}% · {label}
    </span>
  );
}
