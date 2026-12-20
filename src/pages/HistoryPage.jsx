import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  History,
  Phone,
  ShieldCheck,
  TrendingDown,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatCurrency, formatDateLabel, formatTime12h } from '../utils/format.js';

const TABS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'pending', label: 'Pending' },
  { id: 'past', label: 'Past Rides' },
  { id: 'cancelled', label: 'Cancelled' },
];

export default function HistoryPage({ refreshToken, onDataChanged, onNotify }) {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [history, setHistory] = useState({
    counts: { upcoming: 0, pending: 0, past: 0, cancelled: 0 },
    upcoming: [],
    pending: [],
    past: [],
    cancelled: [],
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (err) {
      onNotify?.(err.message || 'Could not load booking history.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, refreshToken]);

  const handleCancel = async (booking) => {
    const confirmed = window.confirm(
      `Cancel booking ${booking.bookingId}? If confirmed, your seat(s) will be automatically released.`
    );
    if (!confirmed) return;

    setBusyId(booking.bookingId);
    try {
      const data = await api.cancelBooking(booking.bookingId);
      onNotify?.(data.message, 'info');
      await loadHistory();
      onDataChanged?.();
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const items = history[activeTab] || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink-primary">
          Booking History
        </h1>
        <p className="text-sm text-ink-secondary mt-1">
          Complete log of your upcoming, pending, completed, and cancelled shared rides.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition border ${
                active
                  ? 'bg-brand-600 text-white border-brand-700'
                  : 'bg-white text-ink-secondary border-surface-border hover:bg-surface-muted'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-mono ${
                  active ? 'bg-white/20 text-white' : 'bg-surface-muted text-ink-primary'
                }`}
              >
                {history.counts?.[tab.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-5 h-32 animate-pulse bg-white/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title={`No ${activeTab} bookings`}
          description="When you book a seat or accept passengers on your rides, their Booking IDs and trip history appear here."
        />
      ) : (
        <div className="space-y-3.5">
          {items.map((booking) => {
            const counterpart =
              booking.role === 'driver' ? booking.passenger : booking.driver;
            const canCancel = ['pending', 'accepted'].includes(booking.status) &&
              booking.ride?.status === 'active' &&
              activeTab !== 'past';

            return (
              <article
                key={booking.bookingId}
                className="card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md border border-brand-100">
                      {booking.bookingId}
                    </span>
                    <StatusBadge status={booking.status} />
                    <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                      {booking.role === 'driver' ? 'As Driver' : 'As Passenger'}
                    </span>
                  </div>

                  {booking.ride && (
                    <h2 className="text-lg font-extrabold text-ink-primary truncate">
                      {booking.ride.origin} → {booking.ride.destination}
                    </h2>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                    {booking.ride && (
                      <>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-brand-600" />
                          {formatDateLabel(booking.ride.departureDate)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="h-3.5 w-3.5 text-brand-600" />
                          {formatTime12h(booking.ride.departureTime)}
                        </span>
                      </>
                    )}
                    {counterpart && (
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
                        {booking.role === 'driver' ? 'Passenger' : 'Driver'}:{' '}
                        <strong className="text-ink-primary">{counterpart.name}</strong>
                      </span>
                    )}
                    {counterpart?.phone && (
                      <span className="inline-flex items-center gap-1 font-mono text-brand-700">
                        <Phone className="h-3 w-3" />
                        {counterpart.phone}
                      </span>
                    )}
                  </div>

                  {booking.cancelReason && (
                    <p className="text-xs text-rose-600 font-medium">{booking.cancelReason}</p>
                  )}
                </div>

                <div className="flex sm:flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0 border-t md:border-t-0 border-surface-border pt-3 md:pt-0">
                  <div className="text-left md:text-right">
                    <div className="font-mono text-xl font-extrabold text-ink-primary leading-none">
                      {formatCurrency(booking.totalCost)}
                    </div>
                    <div className="text-[11px] text-ink-muted mt-1">
                      {booking.seatsRequested} seat{booking.seatsRequested === 1 ? '' : 's'}
                    </div>
                    {booking.savings > 0 && booking.status === 'accepted' && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                        <TrendingDown className="h-3 w-3" />
                        Saved {formatCurrency(booking.savings)}
                      </div>
                    )}
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={busyId === booking.bookingId}
                      onClick={() => handleCancel(booking)}
                      className="btn-danger py-1.5 px-3 text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
