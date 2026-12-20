import { useState } from 'react';
import {
  Building2,
  Car,
  Check,
  Copy,
  IdCard,
  Leaf,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/format.js';

export default function ProfilePage({ stats, locations, onNotify }) {
  const { student, updateProfile, logout } = useAuth();
  const [form, setForm] = useState({
    phone: student?.phone || '',
    neighbourhood: student?.neighbourhood || '',
  });
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyUserId = async () => {
    try {
      await navigator.clipboard.writeText(student.userId);
      setCopied(true);
      onNotify?.(`Copied ${student.userId} to clipboard.`, 'info');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.(`Your User ID is ${student.userId}`, 'info');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await updateProfile(form);
      onNotify?.(data.message, 'success');
    } catch (err) {
      onNotify?.(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink-primary">
            Student Verification &amp; Profile
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Your verified campus identity restricts carpool access strictly to registered students.
          </p>
        </div>
        <button type="button" onClick={logout} className="btn-secondary text-xs">
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Digital Verified Student Pass */}
        <section className="lg:col-span-3 rounded-3xl bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 text-white p-6 sm:p-8 shadow-lg flex flex-col justify-between gap-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-brand-100">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Verified Student Pass
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-3">{student?.name}</h2>
              <p className="text-brand-200 text-sm mt-0.5 flex items-center gap-1.5">
                <Building2 className="h-4 w-4" />
                {student?.college}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyUserId}
              className="rounded-2xl bg-white/10 border border-white/20 px-4 py-2.5 text-left hover:bg-white/20 transition"
              title="Copy User ID"
            >
              <div className="text-[10px] font-semibold uppercase tracking-wider text-brand-200">
                Login User ID
              </div>
              <div className="flex items-center gap-2 font-mono text-lg font-extrabold mt-0.5">
                {student?.userId}
                {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4 opacity-80" />}
              </div>
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 border-t border-white/15 pt-5 text-sm">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-brand-200 flex items-center gap-1">
                <IdCard className="h-3.5 w-3.5" />
                Student ID
              </div>
              <div className="font-mono font-bold mt-1">{student?.studentId}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide text-brand-200 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                Neighbourhood
              </div>
              <div className="font-bold mt-1">{student?.neighbourhood}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide text-brand-200 flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                Verified Phone
              </div>
              <div className="font-mono font-bold mt-1">{student?.phone}</div>
            </div>
          </div>
        </section>

        {/* Update Contact & Default Area */}
        <section className="lg:col-span-2 card p-6">
          <h3 className="text-base font-extrabold text-ink-primary">Commute Preferences</h3>
          <p className="text-xs text-ink-secondary mt-1 mb-4">
            Used for automatic ride matching and confirmed driver/passenger coordination.
          </p>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="label-text" htmlFor="prof-neighbourhood">
                Default Neighbourhood
              </label>
              <input
                id="prof-neighbourhood"
                list="profile-neighbourhoods"
                className="input-field"
                value={form.neighbourhood}
                onChange={(e) => setForm({ ...form, neighbourhood: e.target.value })}
                required
              />
              <datalist id="profile-neighbourhoods">
                {(locations?.neighbourhoods || []).map((n) => (
                  <option key={n.name} value={n.name} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="label-text" htmlFor="prof-phone">
                Phone Number
              </label>
              <input
                id="prof-phone"
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>

            <button type="submit" disabled={saving} className="btn-primary w-full">
              {saving ? 'Updating...' : 'Save Preferences'}
            </button>
          </form>
        </section>
      </div>

      {/* Personal Commute Impact Stats */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-2xl font-extrabold text-ink-primary leading-none">
              {stats?.user?.ridesPosted ?? 0}
            </div>
            <div className="text-xs text-ink-secondary mt-1">Rides Posted</div>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-2xl font-extrabold text-ink-primary leading-none">
              {stats?.user?.bookingsMade ?? 0}
            </div>
            <div className="text-xs text-ink-secondary mt-1">Ride Bookings</div>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-2xl font-extrabold text-ink-primary leading-none">
              {formatCurrency(stats?.user?.moneySaved ?? 0)}
            </div>
            <div className="text-xs text-ink-secondary mt-1">Personal Fare Saved</div>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-3.5">
          <div className="h-11 w-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-2xl font-extrabold text-ink-primary leading-none">
              {stats?.user?.co2SavedKg ?? 0} kg
            </div>
            <div className="text-xs text-ink-secondary mt-1">CO₂ Reduced</div>
          </div>
        </div>
      </section>
    </div>
  );
}
