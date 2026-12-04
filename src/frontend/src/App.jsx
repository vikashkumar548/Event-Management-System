import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import EventDetailModal from './components/EventDetailModal';
import BookingPassModal from './components/BookingPassModal';
import NotificationsDrawer from './components/NotificationsDrawer';
import HomePage from './pages/HomePage';
import ParticipantPortal from './pages/ParticipantPortal';
import OrganiserDashboard from './pages/OrganiserDashboard';
import AdminDashboard from './pages/AdminDashboard';

function AppShell() {
  const {
    user,
    offlineMode,
    apiUnreachable,
    enableOfflinePreview,
    bookEvent,
    toast,
    showToast
  } = useApp();

  const [activePage, setActivePage] = useState('home'); // home | participant | organiser | admin
  const [showAuth, setShowAuth] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [passBooking, setPassBooking] = useState(null);

  const primaryRole = user?.roles?.[0];

  const handleAuthSuccess = (loggedInUser) => {
    const role = loggedInUser?.roles?.[0];
    if (role === 'SuperAdmin') setActivePage('admin');
    else if (role === 'EventOrganiser') setActivePage('organiser');
  };

  const handleQuickBook = async (ev) => {
    if (!user) {
      setSelectedEvent(ev);
      setShowAuth(true);
      return;
    }
    try {
      const booking = await bookEvent(ev.id);
      setPassBooking(booking);
    } catch (err) {
      showToast(err.message || 'Booking failed.', 'error');
    }
  };

  return (
    <div>
      {apiUnreachable && !offlineMode && (
        <div className="offline-banner">
          <span>
            ASP.NET Core API was not detected on <code>http://localhost:5158/api</code>. Showing public preview events.
          </span>
          <button className="btn btn-dark btn-sm" onClick={enableOfflinePreview}>
            Enable Full Offline UI Preview (All 3 Roles)
          </button>
        </div>
      )}

      {offlineMode && (
        <div className="offline-banner" style={{ background: '#eef2ff', borderColor: '#c7d2fe', color: '#3730a3' }}>
          <span>
            <strong>Offline UI Preview Active:</strong> Explore Super Admin, Organiser & Participant portals. Start the .NET 8 API for live SQL Server/EF Core persistence.
          </span>
        </div>
      )}

      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        onOpenAuth={() => setShowAuth(true)}
        onOpenNotifications={() => setShowNotifications(true)}
      />

      {activePage === 'admin' && primaryRole === 'SuperAdmin' ? (
        <AdminDashboard />
      ) : activePage === 'organiser' &&
        (primaryRole === 'EventOrganiser' || primaryRole === 'SuperAdmin') ? (
        <OrganiserDashboard />
      ) : activePage === 'participant' && user ? (
        <ParticipantPortal
          onViewPass={(b) => setPassBooking(b)}
          onBrowseEvents={() => setActivePage('home')}
        />
      ) : (
        <HomePage
          onSelectEvent={(ev) => setSelectedEvent(ev)}
          onQuickBook={handleQuickBook}
        />
      )}

      {showAuth && (
        <AuthModal onClose={() => setShowAuth(false)} onSuccess={handleAuthSuccess} />
      )}

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onRequireAuth={() => {
            setSelectedEvent(null);
            setShowAuth(true);
          }}
          onBooked={(booking) => setPassBooking(booking)}
        />
      )}

      {passBooking && (
        <BookingPassModal booking={passBooking} onClose={() => setPassBooking(null)} />
      )}

      {showNotifications && (
        <NotificationsDrawer onClose={() => setShowNotifications(false)} />
      )}

      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
