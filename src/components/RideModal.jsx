import { useEffect, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { formatCurrency, toIsoDate } from '../utils/format.js';

export default function RideModal({
  open,
  onClose,
  onSubmit,
  locations,
  defaultNeighbourhood = '',
  editingRide = null,
}) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [form, setForm] = useState({
    origin: defaultNeighbourhood,
    destination: '',
    departureDate: toIsoDate(tomorrow),
    departureTime: '08:30',
    totalSeats: 3,
    costMode: 'per_passenger',
    costPerPassenger: 60,
    totalCost: 240,
    vehicle: '',
    pickupNote: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingRide) {
      setForm({
        origin: editingRide.origin || '',
        destination: editingRide.destination || '',
        departureDate: editingRide.departureDate || toIsoDate(tomorrow),
        departureTime: editingRide.departureTime || '08:30',
        totalSeats: editingRide.totalSeats || 3,
        costMode: editingRide.costMode || 'per_passenger',
        costPerPassenger: editingRide.costPerPassenger ?? 60,
        totalCost: editingRide.totalCost ?? 240,
        vehicle: editingRide.vehicle || '',
        pickupNote: editingRide.pickupNote || '',
      });
    } else {
      setForm({
        origin: defaultNeighbourhood || '',
        destination: '',
        departureDate: toIsoDate(tomorrow),
        departureTime: '08:30',
        totalSeats: 3,
        costMode: 'per_passenger',
        costPerPassenger: 60,
        totalCost: 240,
        vehicle: '',
        pickupNote: '',
      });
    }
  }, [open, editingRide, defaultNeighbourhood]);

  if (!open) return null;

  const seatsNum = Math.max(1, Math.min(7, Number(form.totalSeats) || 1));
  const previewPerPassenger =
    form.costMode === 'split_equal'
      ? Math.round((Number(form.totalCost) || 0) / (seatsNum + 1))
      : Math.round(Number(form.costPerPassenger) || 0);
  const previewTotalPool =
    form.costMode === 'split_equal'
      ? Math.round(Number(form.totalCost) || 0)
      : previewPerPassenger * seatsNum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.origin.trim() || !form.destination.trim()) {
      setError('Please enter both a starting neighbourhood and destination.');
      return;
    }
    if (form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase()) {
      setError('Starting neighbourhood and destination must be different.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        departureDate: form.departureDate,
        departureTime: form.departureTime,
        totalSeats: seatsNum,
        availableSeats: seatsNum,
        costMode: form.costMode,
        costPerPassenger: Number(form.costPerPassenger),
        totalCost: Number(form.totalCost),
        vehicle: form.vehicle.trim(),
        pickupNote: form.pickupNote.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save ride.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-xl max-h-[92vh] overflow-y-auto p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-extrabold text-ink-primary">
              {editingRide ? `Edit Ride ${editingRide.rideId}` : 'Post a New Ride'}
            </h2>
            <p className="text-sm text-ink-secondary mt-0.5">
              Share your daily route with verified students and split commuting expenses.
            </p>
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

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text" htmlFor="ride-origin">
                Starting Neighbourhood
              </label>
              <input
                id="ride-origin"
                list="neighbourhood-list"
                className="input-field"
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                placeholder="e.g., Indiranagar"
                required
              />
            </div>
            <div>
              <label className="label-text" htmlFor="ride-dest">
                Destination
              </label>
              <input
                id="ride-dest"
                list="destination-list"
                className="input-field"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                placeholder="e.g., Main Campus North Gate"
                required
              />
            </div>
          </div>

          <datalist id="neighbourhood-list">
            {(locations?.neighbourhoods || []).map((n) => (
              <option key={n.name} value={n.name} />
            ))}
          </datalist>
          <datalist id="destination-list">
            {(locations?.destinations || []).map((d) => (
              <option key={d.name} value={d.name} />
            ))}
          </datalist>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text" htmlFor="ride-date">
                Departure Date
              </label>
              <input
                id="ride-date"
                type="date"
                className="input-field"
                value={form.departureDate}
                onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-text" htmlFor="ride-time">
                Departure Time
              </label>
              <input
                id="ride-time"
                type="time"
                className="input-field"
                value={form.departureTime}
                onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label-text" htmlFor="ride-seats">
                Available Seats
              </label>
              <select
                id="ride-seats"
                className="input-field"
                value={form.totalSeats}
                onChange={(e) => setForm({ ...form, totalSeats: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'seat' : 'seats'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Cost Sharing Calculator */}
          <div className="rounded-2xl border border-brand-100 bg-brand-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand-800">
                <Calculator className="h-4 w-4" />
                Cost Sharing Calculator
              </div>
              <div className="inline-flex rounded-lg bg-white p-0.5 border border-surface-border text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, costMode: 'per_passenger' })}
                  className={`rounded-md px-2.5 py-1 transition ${
                    form.costMode === 'per_passenger'
                      ? 'bg-brand-600 text-white'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Fixed / Seat
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, costMode: 'split_equal' })}
                  className={`rounded-md px-2.5 py-1 transition ${
                    form.costMode === 'split_equal'
                      ? 'bg-brand-600 text-white'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Split Fuel Equally
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 items-center">
              {form.costMode === 'per_passenger' ? (
                <div>
                  <label className="label-text" htmlFor="ride-cost-per">
                    Cost per Passenger (₹)
                  </label>
                  <input
                    id="ride-cost-per"
                    type="number"
                    min="0"
                    max="10000"
                    className="input-field font-mono"
                    value={form.costPerPassenger}
                    onChange={(e) => setForm({ ...form, costPerPassenger: e.target.value })}
                    required
                  />
                </div>
              ) : (
                <div>
                  <label className="label-text" htmlFor="ride-cost-total">
                    Total Trip Fuel Cost (₹)
                  </label>
                  <input
                    id="ride-cost-total"
                    type="number"
                    min="1"
                    max="10000"
                    className="input-field font-mono"
                    value={form.totalCost}
                    onChange={(e) => setForm({ ...form, totalCost: e.target.value })}
                    required
                  />
                </div>
              )}

              <div className="rounded-xl bg-white border border-brand-100 px-3.5 py-2.5">
                <div className="text-[11px] font-semibold text-ink-muted">
                  {form.costMode === 'split_equal'
                    ? `Split across driver + ${seatsNum} riders`
                    : `Full vehicle passenger pool (${seatsNum} seats)`}
                </div>
                <div className="flex items-baseline justify-between mt-0.5">
                  <span className="font-mono text-lg font-extrabold text-brand-700">
                    {formatCurrency(previewPerPassenger)}/seat
                  </span>
                  <span className="font-mono text-xs text-ink-secondary">
                    Total {formatCurrency(previewTotalPool)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text" htmlFor="ride-vehicle">
                Vehicle Model & Plate (optional)
              </label>
              <input
                id="ride-vehicle"
                className="input-field"
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                placeholder="e.g., Honda City (KA-01-AB-1234)"
              />
            </div>
            <div>
              <label className="label-text" htmlFor="ride-pickup">
                Pickup Landmark (optional)
              </label>
              <input
                id="ride-pickup"
                className="input-field"
                value={form.pickupNote}
                onChange={(e) => setForm({ ...form, pickupNote: e.target.value })}
                placeholder="e.g., Metro Gate 2"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Saving...'
                : editingRide
                  ? 'Save Changes'
                  : 'Publish Ride'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
