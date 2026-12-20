import { useCallback, useEffect, useState } from 'react';
import { Car } from 'lucide-react';
import { api } from './api/client.js';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Toast from './components/Toast.jsx';
import RideModal from './components/RideModal.jsx';
import BookingModal from './components/BookingModal.jsx';
import AuthPage from './pages/AuthPage.jsx';
import BoardPage from './pages/BoardPage.jsx';
import MyRidesPage from './pages/MyRidesPage.jsx';
import HistoryPage from './pages/HistoryPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';

function Workspace() {
  const { student, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('board');
  const [locations, setLocations] = useState({ neighbourhoods: [], destinations: [], colleges: [] });
  const [stats, setStats] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);

  const [rideModalOpen, setRideModalOpen] = useState(false);
  const [editingRide, setEditingRide] = useState(null);
  const [bookingRide, setBookingRide] = useState(null);
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadMeta = useCallback(async () => {
    try {
      const [loc, st] = await Promise.all([api.getLocations(), api.getStats()]);
      setLocations(loc);
      setStats(st);
    } catch {
      // handled softly
    }
  }, []);

  useEffect(() => {
    if (student) {
      loadMeta();
    }
  }, [student, refreshToken, loadMeta]);

  const bumpRefresh = useCallback(() => {
    setRefreshToken((n) => n + 1);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface-canvas gap-3">
        <div className="h-12 w-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center animate-pulse">
          <Car className="h-6 w-6" />
        </div>
        <p className="text-sm font-semibold text-ink-secondary">Loading CampusPool...</p>
      </div>
    );
  }

  if (!student) {
    return (
      <>
        <AuthPage onNotify={notify} />
        <Toast toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const handleSaveRide = async (payload) => {
    if (editingRide) {
      const data = await api.updateRide(editingRide.rideId, payload);
      notify(data.message, 'success');
    } else {
      const data = await api.createRide(payload);
      notify(data.message, 'success');
    }
    setEditingRide(null);
    bumpRefresh();
  };

  const handleCreateBooking = async (payload) => {
    const data = await api.createBooking(payload);
    notify(data.message, 'success');
    bumpRefresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-canvas">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onPostRide={() => {
          setEditingRide(null);
          setRideModalOpen(true);
        }}
        pendingIncoming={stats?.user?.pendingIncoming || 0}
      />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'board' && (
          <BoardPage
            locations={locations}
            stats={stats}
            refreshToken={refreshToken}
            onRequestSeat={(ride) => setBookingRide(ride)}
            onManageOwn={() => setActiveTab('my-rides')}
            onPostRide={() => {
              setEditingRide(null);
              setRideModalOpen(true);
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'my-rides' && (
          <MyRidesPage
            refreshToken={refreshToken}
            onPostRide={() => {
              setEditingRide(null);
              setRideModalOpen(true);
            }}
            onEditRide={(ride) => {
              setEditingRide(ride);
              setRideModalOpen(true);
            }}
            onDataChanged={bumpRefresh}
            onNotify={notify}
          />
        )}

        {activeTab === 'history' && (
          <HistoryPage
            refreshToken={refreshToken}
            onDataChanged={bumpRefresh}
            onNotify={notify}
          />
        )}

        {activeTab === 'profile' && (
          <ProfilePage stats={stats} locations={locations} onNotify={notify} />
        )}
      </main>

      <RideModal
        open={rideModalOpen}
        onClose={() => {
          setRideModalOpen(false);
          setEditingRide(null);
        }}
        onSubmit={handleSaveRide}
        locations={locations}
        defaultNeighbourhood={student.neighbourhood}
        editingRide={editingRide}
      />

      <BookingModal
        ride={bookingRide}
        open={Boolean(bookingRide)}
        onClose={() => setBookingRide(null)}
        onConfirm={handleCreateBooking}
      />

      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}
