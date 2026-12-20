import {
  Car,
  Compass,
  History,
  LogOut,
  Plus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_ITEMS = [
  { id: 'board', label: 'Find Rides', icon: Compass },
  { id: 'my-rides', label: 'My Rides', icon: Car },
  { id: 'history', label: 'History', icon: History },
  { id: 'profile', label: 'Verification', icon: UserCheck },
];

export default function Navbar({ activeTab, onChangeTab, onPostRide, pendingIncoming = 0 }) {
  const { student, logout } = useAuth();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-surface-border bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onChangeTab('board')}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm group-hover:bg-brand-700 transition">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-extrabold tracking-tight text-ink-primary leading-none">
                CampusPool
              </div>
              <div className="text-[11px] font-medium text-ink-muted mt-0.5 hidden sm:block">
                Student Ride Share Board
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-surface-muted p-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`relative flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-white text-ink-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                  {id === 'my-rides' && pendingIncoming > 0 && (
                    <span className="ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">
                      {pendingIncoming}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onPostRide}
              className="btn-primary py-2 px-3.5 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Post Ride</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-surface-border">
              <button
                type="button"
                onClick={() => onChangeTab('profile')}
                className="flex flex-col items-end text-right hover:opacity-80 transition"
              >
                <span className="text-xs font-bold text-ink-primary leading-tight">
                  {student?.name?.split(' ')[0]}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-brand-700">
                  <ShieldCheck className="h-3 w-3" />
                  {student?.userId}
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg p-2 text-ink-muted hover:bg-surface-muted hover:text-ink-primary transition"
                title="Log out"
                aria-label="Log out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-surface-border bg-white/95 backdrop-blur-md">
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active ? 'text-brand-600' : 'text-ink-muted'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
                {id === 'my-rides' && pendingIncoming > 0 && (
                  <span className="absolute top-2 right-1/4 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                    {pendingIncoming}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
