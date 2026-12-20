import { useCallback, useEffect, useState } from 'react';
import {
  Car,
  Compass,
  Leaf,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import RideCard from '../components/RideCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { formatCurrency } from '../utils/format.js';

export default function BoardPage({
  locations,
  stats,
  refreshToken,
  onRequestSeat,
  onManageOwn,
  onPostRide,
  onNotify,
}) {
  const { student } = useAuth();
  const [filters, setFilters] = useState({
    origin: '',
    destination: '',
    date: '',
    time: '',
    minSeats: 1,
    maxCost: '',
  });
  const [smartMode, setSmartMode] = useState(false);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRides = useCallback(async (activeFilters, isSmart) => {
    setLoading(true);
    setError('');
    try {
      if (isSmart) {
        const data = await api.getMatches({
          origin: activeFilters.origin || student?.neighbourhood || '',
          destination: activeFilters.destination,
          date: activeFilters.date,
          time: activeFilters.time,
        });
        setRides(data.matches || []);
      } else {
        const data = await api.getRides({
          origin: activeFilters.origin,
          destination: activeFilters.destination,
          date: activeFilters.date,
          time: activeFilters.time,
          minSeats: activeFilters.minSeats,
          maxCost: activeFilters.maxCost,
        });
        setRides(data.rides || []);
      }
    } catch (err) {
      setError(err.message || 'Unable to load rides.');
    } finally {
      setLoading(false);
    }
  }, [student?.neighbourhood]);

  useEffect(() => {
    fetchRides(filters, smartMode);
  }, [refreshToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRides(filters, smartMode);
  };

  const handleSmartMatch = () => {
    const nextFilters = {
      ...filters,
      origin: filters.origin || student?.neighbourhood || '',
      time: filters.time || '08:45',
    };
    setFilters(nextFilters);
    setSmartMode(true);
    fetchRides(nextFilters, true);
    onNotify?.(
      `Showing smart matches near ${nextFilters.origin || 'your neighbourhood'}`,
      'info'
    );
  };

  const handleReset = () => {
    const cleared = {
      origin: '',
      destination: '',
      date: '',
      time: '',
      minSeats: 1,
      maxCost: '',
    };
    setFilters(cleared);
    setSmartMode(false);
    fetchRides(cleared, false);
  };

  return (
    <div className="space-y-6">
      {/* Compact Hero + Live Platform Impact */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink-primary">
            Student Ride Share Board
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Logged in from <strong className="text-ink-primary">{student?.neighbourhood}</strong>.
            Find exact or nearby rides heading your way at similar hours.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="card px-3.5 py-2.5 flex items-center gap-2.5">
            <Car className="h-4 w-4 text-brand-600 shrink-0" />
            <div>
              <div className="font-mono text-base font-extrabold text-ink-primary leading-none">
                {stats?.platform?.activeRides ?? 0}
              </div>
              <div className="text-[11px] text-ink-muted">Active Rides</div>
            </div>
          </div>
          <div className="card px-3.5 py-2.5 flex items-center gap-2.5">
            <Users className="h-4 w-4 text-sky-600 shrink-0" />
            <div>
              <div className="font-mono text-base font-extrabold text-ink-primary leading-none">
                {stats?.platform?.openSeats ?? 0}
              </div>
              <div className="text-[11px] text-ink-muted">Open Seats</div>
            </div>
          </div>
          <div className="card px-3.5 py-2.5 flex items-center gap-2.5">
            <Wallet className="h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <div className="font-mono text-base font-extrabold text-ink-primary leading-none">
                {formatCurrency(stats?.platform?.totalStudentSavings ?? 0)}
              </div>
              <div className="text-[11px] text-ink-muted">Saved</div>
            </div>
          </div>
          <div className="card px-3.5 py-2.5 flex items-center gap-2.5">
            <Leaf className="h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <div className="font-mono text-base font-extrabold text-ink-primary leading-none">
                {stats?.platform?.totalCo2SavedKg ?? 0}kg
              </div>
              <div className="text-[11px] text-ink-muted">CO₂ Cut</div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Automatic Ride Matching Panel */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-ink-secondary">
              {smartMode ? 'Automatic Match Mode Active' : 'Search & Filter Rides'}
            </span>
            {smartMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                <Sparkles className="h-3 w-3" />
                Nearby + Similar Hours
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSmartMatch}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-50 border border-brand-200 px-3 py-1.5 text-xs font-bold text-brand-800 hover:bg-brand-100 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Auto-Match My Neighbourhood
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-xl border border-surface-border px-2.5 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-surface-muted transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <form onSubmit={handleSearch} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-1">
            <label className="label-text" htmlFor="filter-origin">
              Starting Area
            </label>
            <input
              id="filter-origin"
              list="board-neighbourhoods"
              className="input-field"
              placeholder={student?.neighbourhood || 'Any area'}
              value={filters.origin}
              onChange={(e) => setFilters({ ...filters, origin: e.target.value })}
            />
          </div>
          <div className="lg:col-span-1">
            <label className="label-text" htmlFor="filter-dest">
              Destination
            </label>
            <input
              id="filter-dest"
              list="board-destinations"
              className="input-field"
              placeholder="Campus / Gate"
              value={filters.destination}
              onChange={(e) => setFilters({ ...filters, destination: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text" htmlFor="filter-date">
              Travel Date
            </label>
            <input
              id="filter-date"
              type="date"
              className="input-field"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text" htmlFor="filter-time">
              Preferred Time
            </label>
            <input
              id="filter-time"
              type="time"
              className="input-field"
              value={filters.time}
              onChange={(e) => setFilters({ ...filters, time: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text" htmlFor="filter-cost">
              Max Fare (₹)
            </label>
            <input
              id="filter-cost"
              type="number"
              min="0"
              className="input-field font-mono"
              placeholder="Any"
              value={filters.maxCost}
              onChange={(e) => setFilters({ ...filters, maxCost: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary w-full py-2.5">
              <Search className="h-4 w-4" />
              Search Rides
            </button>
          </div>
        </form>

        <datalist id="board-neighbourhoods">
          {(locations?.neighbourhoods || []).map((n) => (
            <option key={n.name} value={n.name} />
          ))}
        </datalist>
        <datalist id="board-destinations">
          {(locations?.destinations || []).map((d) => (
            <option key={d.name} value={d.name} />
          ))}
        </datalist>
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-ink-primary">
          {loading
            ? 'Loading rides...'
            : `${rides.length} ${smartMode ? 'Recommended Match' : 'Available Ride'}${
                rides.length === 1 ? '' : 's'
              }`}
        </h2>
        {smartMode && (
          <span className="text-xs text-ink-muted">
            Ranked by neighbourhood proximity, destination zone &amp; time window
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Ride Cards Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card p-5 h-56 animate-pulse bg-white/70" />
          ))}
        </div>
      ) : rides.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={smartMode ? 'No close smart matches right now' : 'No rides match your filters'}
          description="Try clearing a filter, widening your preferred time, or post your own ride so students nearby can join you."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button type="button" onClick={handleReset} className="btn-secondary">
                Show All Rides
              </button>
              <button type="button" onClick={onPostRide} className="btn-primary">
                Post a Ride
              </button>
            </div>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {rides.map((ride) => (
            <RideCard
              key={ride.rideId}
              ride={ride}
              onRequestSeat={onRequestSeat}
              onManageOwn={onManageOwn}
            />
          ))}
        </div>
      )}
    </div>
  );
}
