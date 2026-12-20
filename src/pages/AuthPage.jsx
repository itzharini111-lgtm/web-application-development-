import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Car,
  CheckCircle2,
  Leaf,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatCurrency } from '../utils/format.js';

export default function AuthPage({ onNotify }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [locations, setLocations] = useState({ neighbourhoods: [], colleges: [] });
  const [stats, setStats] = useState(null);
  const [demoAccounts, setDemoAccounts] = useState([]);

  const [userId, setUserId] = useState('');
  const [regForm, setRegForm] = useState({
    name: '',
    studentId: '',
    college: '',
    phone: '',
    neighbourhood: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getLocations().then(setLocations).catch(() => {});
    api
      .getStats()
      .then((data) => {
        setStats(data.platform);
        setDemoAccounts(data.demoAccounts || []);
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e, overrideId = null) => {
    if (e) e.preventDefault();
    const targetId = (overrideId ?? userId).trim();
    if (!targetId) {
      setError('Please enter your unique User ID (e.g., STU-1001).');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const data = await login(targetId);
      onNotify?.(data.message, 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await register(regForm);
      onNotify?.(data.message, 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas flex flex-col lg:flex-row">
      {/* Left Hero Panel */}
      <div className="lg:w-1/2 xl:w-[52%] bg-brand-900 text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-brand-600/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-500 text-brand-900 shadow-lg">
            <Car className="h-6 w-6" />
          </div>
          <div>
            <div className="font-display text-xl font-extrabold tracking-tight">CampusPool</div>
            <div className="text-xs text-brand-200">Verified Student Carpool & Ride Share Board</div>
          </div>
        </div>

        <div className="relative z-10 my-12 space-y-6 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-700 bg-brand-800/70 px-3 py-1 text-xs font-semibold text-brand-200">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-300" />
            Exclusively for verified college students
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
            Share the ride.
            <br />
            <span className="text-brand-300">Split the cost.</span>
          </h1>
          <p className="text-brand-100/85 text-base sm:text-lg leading-relaxed">
            Automatically match with fellow students travelling from the same or nearby
            neighbourhoods to campus at similar hours. Fewer solo cars, lower daily fares.
          </p>

          <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
            <div className="rounded-2xl border border-brand-700/70 bg-brand-800/45 p-4">
              <Sparkles className="h-5 w-5 text-brand-300 mb-2" />
              <div className="font-bold text-sm">Smart Route Matching</div>
              <p className="text-xs text-brand-200/80 mt-1">
                Pairs adjacent neighbourhoods, campus zones &amp; departure windows automatically.
              </p>
            </div>
            <div className="rounded-2xl border border-brand-700/70 bg-brand-800/45 p-4">
              <Wallet className="h-5 w-5 text-brand-300 mb-2" />
              <div className="font-bold text-sm">Fair Cost Splitting</div>
              <p className="text-xs text-brand-200/80 mt-1">
                Live per-passenger fuel split &amp; instant comparison against solo cab fares.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-brand-700/70 pt-6">
          <div>
            <div className="font-mono text-2xl font-extrabold text-white flex items-center gap-1.5">
              <Users className="h-4 w-4 text-brand-300" />
              {stats?.verifiedStudents ?? '—'}
            </div>
            <div className="text-xs text-brand-200/80 mt-0.5">Verified Students</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-extrabold text-white">
              {stats ? formatCurrency(stats.totalStudentSavings) : '—'}
            </div>
            <div className="text-xs text-brand-200/80 mt-0.5">Total Fare Saved</div>
          </div>
          <div>
            <div className="font-mono text-2xl font-extrabold text-white flex items-center gap-1.5">
              <Leaf className="h-4 w-4 text-brand-300" />
              {stats ? `${stats.totalCo2SavedKg} kg` : '—'}
            </div>
            <div className="text-xs text-brand-200/80 mt-0.5">CO₂ Reduced</div>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md space-y-6">
          <div className="inline-flex w-full rounded-xl bg-surface-muted p-1 border border-surface-border">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'login'
                  ? 'bg-white text-ink-primary shadow-sm'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-ink-primary shadow-sm'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              Register
            </button>
          </div>

          <div className="card p-6 sm:p-7">
            <div className="mb-5">
              <h2 className="text-2xl font-extrabold text-ink-primary">
                {mode === 'login' ? 'Sign in with User ID' : 'Create Student Account'}
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                {mode === 'login'
                  ? 'Enter your unique registered User ID to access rides & matching.'
                  : 'Verify your college details to join the campus carpool network.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {error}
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="label-text" htmlFor="login-user-id">
                    Unique User ID
                  </label>
                  <input
                    id="login-user-id"
                    className="input-field font-mono uppercase tracking-wider text-base"
                    placeholder="STU-1001"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value.toUpperCase())}
                    autoComplete="username"
                    required
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Verifying...' : 'Access Carpool Board'}
                  <ArrowRight className="h-4 w-4" />
                </button>

                {demoAccounts.length > 0 && (
                  <div className="pt-4 border-t border-surface-border">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-ink-muted mb-2.5">
                      Quick Demo Student Accounts
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {demoAccounts.map((acc) => (
                        <button
                          key={acc.userId}
                          type="button"
                          onClick={() => handleLogin(null, acc.userId)}
                          className="rounded-xl border border-surface-border bg-surface-canvas px-3 py-2 text-left hover:border-brand-400 hover:bg-brand-50/60 transition"
                        >
                          <div className="font-mono text-xs font-bold text-brand-700">
                            {acc.userId}
                          </div>
                          <div className="text-xs font-semibold text-ink-primary truncate">
                            {acc.name}
                          </div>
                          <div className="text-[10px] text-ink-muted truncate">
                            {acc.neighbourhood}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <label className="label-text" htmlFor="reg-name">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    className="input-field"
                    placeholder="e.g., Harini Krishnan"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    required
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label-text" htmlFor="reg-sid">
                      College Student ID
                    </label>
                    <input
                      id="reg-sid"
                      className="input-field font-mono uppercase"
                      placeholder="CSC2026-108"
                      value={regForm.studentId}
                      onChange={(e) =>
                        setRegForm({ ...regForm, studentId: e.target.value.toUpperCase() })
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="label-text" htmlFor="reg-phone">
                      Phone Number
                    </label>
                    <input
                      id="reg-phone"
                      className="input-field"
                      placeholder="+91 98765 43210"
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label-text" htmlFor="reg-college">
                    College / Institution
                  </label>
                  <input
                    id="reg-college"
                    list="college-list"
                    className="input-field"
                    placeholder="Select or type your college"
                    value={regForm.college}
                    onChange={(e) => setRegForm({ ...regForm, college: e.target.value })}
                    required
                  />
                  <datalist id="college-list">
                    {(locations?.colleges || []).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="label-text" htmlFor="reg-neighbourhood">
                    Home Neighbourhood
                  </label>
                  <input
                    id="reg-neighbourhood"
                    list="reg-neighbourhood-list"
                    className="input-field"
                    placeholder="e.g., Indiranagar"
                    value={regForm.neighbourhood}
                    onChange={(e) => setRegForm({ ...regForm, neighbourhood: e.target.value })}
                    required
                  />
                  <datalist id="reg-neighbourhood-list">
                    {(locations?.neighbourhoods || []).map((n) => (
                      <option key={n.name} value={n.name} />
                    ))}
                  </datalist>
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-sky-50 border border-sky-100 px-3 py-2 text-xs text-sky-800">
                  <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    Registration verifies your Student ID &amp; college and generates a unique User ID
                    for secure login.
                  </span>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Registering...' : 'Register & Get User ID'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
