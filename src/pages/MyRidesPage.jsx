import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatCurrency, formatDateLabel, formatTime12h } from '../utils/format.js';

export default function MyRidesPage({
  refreshToken,
  onPostRide,
  onEditRide,
  onDataChanged,
  onNotify,
}) {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadMyRides = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getMyRides();
      setRides(data.rides || []);
    } catch (err) {
      onNotify?.(err.message || 'Could not load your rides.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadMyRides();
  }, [loadMyRides, refreshToken]);

  const handleRespond = async (bookingId, decision) => {
    setBusyId(bookingId);
    try {
      const data = await api.respondBooking(bookingId, decision);
      onNotify?.(data.message, 'success');
      await loadMyRides();
      onDataChanged?.();
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelRide = async (ride) => {
    const confirmed = window.confirm(
      `Cancel ride ${ride.rideId} (${ride.origin} → ${ride.destination})? Any active bookings will also be cancelled.`
    );
    if (!confirmed) return;

    setBusyId(ride.rideId);
    try {
      const data = await api.cancelRide(ride.rideId);
      onNotify?.(data.message, 'info');
      await loadMyRides();
      onDataChanged?.();
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteRide = async (ride) => {
    setBusyId(ride.rideId);
    try {
      const data = await api.updateRide(ride.rideId, { status: 'completed' });
      onNotify?.(`Ride ${ride.rideId} marked as completed.`, 'success');
      await loadMyRides();
      onDataChanged?.();
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink-primary">
            My Posted Rides
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Review incoming passenger requests, edit ride details, or cancel trips.
          </p>
        </div>
        <button type="button" onClick={onPostRide} className="btn-primary">
          <Plus className="h-4 w-4" />
          Post New Ride
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="card p-6 h-48 animate-pulse bg-white/70" />
          ))}
        </div>
      ) : rides.length === 0 ? (
        <EmptyState
          icon={Car}
          title="You haven't posted any rides yet"
          description="Driving to campus soon? Offer empty seats to students in your neighbourhood and split the fuel expense."
          action={
            <button type="button" onClick={onPostRide} className="btn-primary">
              <Plus className="h-4 w-4" />
              Post Your First Ride
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {rides.map((ride) => {
            const pendingCount = ride.requests?.filter((r) => r.status === 'pending').length || 0;
            const acceptedCount = ride.requests?.filter((r) => r.status === 'accepted').length || 0;

            return (
              <section key={ride.rideId} className="card p-5 sm:p-6 space-y-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ink-muted bg-surface-muted px-2 py-0.5 rounded-md">
                        {ride.rideId}
                      </span>
                      <StatusBadge status={ride.status} />
                      {pendingCount > 0 && (
                        <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-xs font-bold">
                          {pendingCount} pending request{pendingCount === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-extrabold text-ink-primary">
                      {ride.origin} → {ride.destination}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-brand-600" />
                        {formatDateLabel(ride.departureDate)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Clock className="h-3.5 w-3.5 text-brand-600" />
                        {formatTime12h(ride.departureTime)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-brand-600" />
                        {ride.availableSeats} / {ride.totalSeats} seats open
                      </span>
                      <span className="font-mono font-bold text-brand-700">
                        {formatCurrency(ride.costPerPassenger)} / seat
                      </span>
                    </div>
                  </div>

                  {ride.status === 'active' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditRide(ride)}
                        className="btn-secondary py-2 px-3 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ride.rideId}
                        onClick={() => handleCompleteRide(ride)}
                        className="btn-secondary py-2 px-3 text-xs text-sky-700 border-sky-200 hover:bg-sky-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                      <button
                        type="button"
                        disabled={busyId === ride.rideId}
                        onClick={() => handleCancelRide(ride)}
                        className="btn-danger py-2 px-3 text-xs"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Ride
                      </button>
                    </div>
                  )}
                </div>

                {/* Passenger Requests Manifest */}
                <div className="border-t border-surface-border pt-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-ink-secondary">
                      Booking Requests ({ride.requests?.length || 0}) · {acceptedCount} Confirmed
                    </h3>
                  </div>

                  {!ride.requests?.length ? (
                    <p className="text-sm text-ink-muted py-2">
                      No seat requests yet. Verified students travelling near {ride.origin} will see
                      this ride automatically.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {ride.requests.map((reqItem) => (
                        <div
                          key={reqItem.bookingId}
                          className="rounded-xl border border-surface-border bg-surface-canvas p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-ink-muted">
                                {reqItem.bookingId}
                              </span>
                              <StatusBadge status={reqItem.status} />
                              <span className="text-xs font-semibold text-ink-secondary">
                                {reqItem.seatsRequested} seat{reqItem.seatsRequested === 1 ? '' : 's'} ·{' '}
                                <span className="font-mono text-brand-700">
                                  {formatCurrency(reqItem.totalCost)}
                                </span>
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-ink-primary">
                                {reqItem.passenger?.name}
                              </span>
                              <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
                              <span className="text-xs text-ink-secondary">
                                {reqItem.passenger?.neighbourhood} · {reqItem.passenger?.studentId}
                              </span>
                              {reqItem.passenger?.phone && (
                                <span className="inline-flex items-center gap-1 text-xs font-mono text-brand-700">
                                  <Phone className="h-3 w-3" />
                                  {reqItem.passenger.phone}
                                </span>
                              )}
                            </div>
                            {reqItem.note && (
                              <p className="text-xs text-ink-secondary italic">&ldquo;{reqItem.note}&rdquo;</p>
                            )}
                          </div>

                          {reqItem.status === 'pending' && ride.status === 'active' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={busyId === reqItem.bookingId}
                                onClick={() => handleRespond(reqItem.bookingId, 'accept')}
                                className="btn-primary py-1.5 px-3 text-xs"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={busyId === reqItem.bookingId}
                                onClick={() => handleRespond(reqItem.bookingId, 'reject')}
                                className="btn-danger py-1.5 px-3 text-xs"
                              >
                                <X className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
