const STYLES = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-sky-50 text-sky-700 border-sky-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-stone-100 text-stone-600 border-stone-200',
};

const LABELS = {
  active: 'Active',
  accepted: 'Confirmed',
  completed: 'Completed',
  pending: 'Pending',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[key] || 'bg-stone-100 text-stone-700 border-stone-200'
      }`}
    >
      {LABELS[key] || status}
    </span>
  );
}
