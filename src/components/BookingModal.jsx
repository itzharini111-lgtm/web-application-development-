import { useEffect, useState } from 'react';
import { Calendar, Clock, Leaf, ShieldCheck, TrendingDown, X } from 'lucide-react';
import { formatCurrency, formatDateLabel, formatTime12h } from '../utils/format.js';

export default function BookingModal({ ride, open, onClose, onConfirm }) {
  const [seats, setSeats] = useState(1);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSeats(1);
      setNote('');
      setError('');
    }
  }, [open, ride]);

  if (!open || !ride) return null;

  const totalCost = ride.costPerPassenger * seats;
  const totalSolo = (ride.soloFareEstimate || ride.costPerPassenger) * seats;
  const totalSavings = Math.max(0, totalSolo - totalCost);
  const totalCo2 = Number(((ride.co2SavedPerPassengerKg || 1.2) * seats).toFixed(1));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onConfirm({
        rideId: ride.rideId,
        seatsRequested: seats,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div className="card w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
              {ride.rideId}
            </span>
            <h2 className="text-xl font-extrabold text-ink-primary mt-1.5">Request a Seat</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink-primary transition"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-surface-muted p-4 space-y-2 mb-4">
          <div className="text-sm font-bold text-ink-primary">
            {ride.origin} → {ride.destination}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              {formatDateLabel(ride.departureDate)}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="h-3.5 w-3.5 text-brand-600" />
              {formatTime12h(ride.departureTime)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-ink-secondary pt-1">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
            Driver: <strong className="text-ink-primary">{ride.driver?.name}</strong> ({ride.driver?.college})
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="booking-seats">
              Seats Needed ({ride.availableSeats} available)
            </label>
            <select
              id="booking-seats"
              className="input-field"
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
            >
              {Array.from({ length: ride.availableSeats }).map((_, idx) => {
                const count = idx + 1;
                return (
                  <option key={count} value={count}>
                    {count} {count === 1 ? 'seat' : 'seats'}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="booking-note">
              Note for Driver (optional)
            </label>
            <textarea
              id="booking-note"
              rows={2}
              className="input-field resize-none"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., I'll wait near the main bus bay 5 mins early."
              maxLength={180}
            />
          </div>

          <div className="rounded-2xl border border-brand-100 bg-brand-50/50 p-3.5 space-y-2 text-sm">
            <div className="flex items-center justify-between text-ink-secondary">
              <span>Shared cost ({seats} × {formatCurrency(ride.costPerPassenger)})</span>
              <span className="font-mono font-extrabold text-brand-800 text-base">
                {formatCurrency(totalCost)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-emerald-700 font-medium">
              <span className="inline-flex items-center gap-1">
                <TrendingDown className="h-3.5 w-3.5" />
                Est. savings vs solo cab ({formatCurrency(totalSolo)})
              </span>
              <span className="font-mono">{formatCurrency(totalSavings)} saved</span>
            </div>
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-1">
                <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                Estimated CO₂ reduced
              </span>
              <span className="font-mono">~{totalCo2} kg</span>
            </div>
          </div>

          <p className="text-xs text-ink-muted">
            A unique Booking ID is generated immediately. The driver&apos;s phone number is shared once
            your request is confirmed.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Sending...' : 'Confirm Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
