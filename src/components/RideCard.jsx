import {
  Calendar,
  CarFront,
  Clock,
  Leaf,
  MapPin,
  Phone,
  ShieldCheck,
  TrendingDown,
  Users,
} from 'lucide-react';
import MatchBadge from './MatchBadge.jsx';
import StatusBadge from './StatusBadge.jsx';
import { formatCurrency, formatDateLabel, formatTime12h } from '../utils/format.js';

export default function RideCard({ ride, onRequestSeat, onManageOwn }) {
  const full = ride.availableSeats <= 0;
  const takenSeats = Math.max(0, ride.totalSeats - ride.availableSeats);

  return (
    <article className="card p-5 transition duration-200 hover:shadow-hover flex flex-col justify-between gap-4">
      <div className="space-y-4">
        {/* Top Meta Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-ink-muted bg-surface-muted px-2 py-0.5 rounded-md">
              {ride.rideId}
            </span>
            <MatchBadge match={ride.match} />
            {ride.myBooking && <StatusBadge status={ride.myBooking.status} />}
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-ink-secondary">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              {formatDateLabel(ride.departureDate)}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="h-3.5 w-3.5 text-brand-600" />
              {formatTime12h(ride.departureTime)}
            </span>
          </div>
        </div>

        {/* Route Timeline */}
        <div className="flex items-stretch gap-3">
          <div className="flex flex-col items-center py-1">
            <span className="h-3 w-3 rounded-full border-2 border-brand-600 bg-white" />
            <span className="w-px flex-1 bg-surface-border my-1" />
            <span className="h-3 w-3 rounded-full bg-brand-600" />
          </div>
          <div className="flex-1 min-w-0 space-y-2.5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                From
              </div>
              <div className="text-base font-bold text-ink-primary truncate">{ride.origin}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                To
              </div>
              <div className="text-base font-bold text-ink-primary truncate">
                {ride.destination}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0 pl-2">
            <div className="font-mono text-2xl font-extrabold text-brand-700 leading-none">
              {formatCurrency(ride.costPerPassenger)}
            </div>
            <div className="text-[11px] font-medium text-ink-muted mt-1">
              {ride.costMode === 'split_equal' ? 'split / rider' : 'per seat'}
            </div>
            {ride.savingsPerPassenger > 0 && (
              <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <TrendingDown className="h-3 w-3" />
                Save {formatCurrency(ride.savingsPerPassenger)}
              </div>
            )}
          </div>
        </div>

        {/* Match Reasons */}
        {ride.match?.reasons?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {ride.match.reasons.map((reason) => (
              <span
                key={reason}
                className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-800 border border-brand-100"
              >
                {reason}
              </span>
            ))}
          </div>
        )}

        {/* Details Strip */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary pt-1 border-t border-surface-border/70">
          <span className="inline-flex items-center gap-1.5">
            <CarFront className="h-3.5 w-3.5 text-ink-muted" />
            {ride.vehicle}
          </span>
          <span className="inline-flex items-center gap-1">
            <Leaf className="h-3.5 w-3.5 text-emerald-600" />
            ~{ride.co2SavedPerPassengerKg} kg CO₂ saved
          </span>
          {ride.pickupNote && (
            <span className="inline-flex items-center gap-1 truncate max-w-full">
              <MapPin className="h-3.5 w-3.5 text-ink-muted shrink-0" />
              <span className="truncate">{ride.pickupNote}</span>
            </span>
          )}
        </div>
      </div>

      {/* Footer: Driver + Seats + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-surface-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-full bg-brand-100 text-brand-800 flex items-center justify-center font-bold text-sm shrink-0">
            {ride.driver?.name
              ?.split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-ink-primary truncate">
                {ride.driver?.name}
              </span>
              {ride.driver?.verified && (
                <ShieldCheck
                  className="h-3.5 w-3.5 text-sky-600 shrink-0"
                  title="Verified Student"
                />
              )}
            </div>
            <div className="text-[11px] text-ink-muted truncate">
              {ride.driver?.college}
              {ride.driver?.phone && (
                <span className="inline-flex items-center gap-1 ml-2 text-brand-700 font-mono">
                  <Phone className="h-3 w-3" />
                  {ride.driver.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1">
              {Array.from({ length: ride.totalSeats }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 w-2.5 rounded-full ${
                    idx < takenSeats ? 'bg-ink-muted/40' : 'bg-brand-500'
                  }`}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary mt-1">
              <Users className="h-3 w-3" />
              {full ? 'Full' : `${ride.availableSeats} of ${ride.totalSeats} open`}
            </span>
          </div>

          {ride.isDriver ? (
            <button
              type="button"
              onClick={() => onManageOwn?.(ride)}
              className="btn-secondary py-2 px-3.5 text-xs"
            >
              Manage Ride
            </button>
          ) : ride.myBooking ? (
            <span className="rounded-xl bg-surface-muted px-3 py-2 text-xs font-mono font-semibold text-ink-secondary">
              {ride.myBooking.bookingId}
            </span>
          ) : (
            <button
              type="button"
              disabled={full}
              onClick={() => onRequestSeat?.(ride)}
              className="btn-primary py-2 px-4 text-xs"
            >
              {full ? 'Full' : 'Request Seat'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
