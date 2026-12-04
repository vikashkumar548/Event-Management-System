import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Ticket,
  XCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ParticipantPortal({ onViewPass, onBrowseEvents }) {
  const {
    user,
    offlineMode,
    bookingsApi,
    demoBookings,
    setDemoBookings,
    setEvents,
    notifications,
    setNotifications,
    notificationsApi,
    updateProfile,
    showToast
  } = useApp();

  const [tab, setTab] = useState('upcoming'); // upcoming | waitlist | history | reminders | profile
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    organization: user?.organization || '',
    jobTitle: user?.jobTitle || '',
    phoneNumber: user?.phoneNumber || '',
    city: user?.city || '',
    bio: user?.bio || ''
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || '',
        organization: user.organization || '',
        jobTitle: user.jobTitle || '',
        phoneNumber: user.phoneNumber || '',
        city: user.city || '',
        bio: user.bio || ''
      });
    }
  }, [user]);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    if (offlineMode) {
      setBookings(demoBookings.filter((b) => b.participantId === user.id));
      return;
    }
    setLoading(true);
    try {
      const list = await bookingsApi.getMyBookings();
      setBookings(list || []);
    } catch (err) {
      showToast(err.message || 'Could not load bookings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, offlineMode, demoBookings, bookingsApi, showToast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancelBooking = async (booking) => {
    if (offlineMode) {
      const wasConfirmed = booking.status === 'Confirmed';
      setDemoBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id
            ? { ...b, status: 'Cancelled', waitlistPosition: null, cancelledAt: new Date().toISOString() }
            : b
        )
      );
      if (wasConfirmed) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === booking.eventId
              ? {
                  ...ev,
                  confirmedCount: Math.max(0, ev.confirmedCount - 1),
                  availableSeats: ev.availableSeats + 1
                }
              : ev
          )
        );
      }
      setNotifications((prev) => [
        {
          id: Date.now(),
          eventId: booking.eventId,
          type: 'CancellationAlert',
          title: `Booking Cancelled: ${booking.eventTitle}`,
          message: `Booking ${booking.bookingCode} has been cancelled.`,
          isRead: false,
          createdAt: new Date().toISOString()
        },
        ...prev
      ]);
      showToast('Booking cancelled.');
      return;
    }

    try {
      await bookingsApi.cancelBooking(booking.id);
      await loadBookings();
      showToast('Booking cancelled successfully.');
    } catch (err) {
      showToast(err.message || 'Cancellation failed.', 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(profileForm);
    } catch (err) {
      showToast(err.message || 'Profile update failed.', 'error');
    }
  };

  const confirmedUpcoming = bookings.filter((b) => b.status === 'Confirmed');
  const waitlisted = bookings.filter((b) => b.status === 'Waitlisted');
  const history = bookings.filter((b) => b.status === 'Cancelled');

  const activeList =
    tab === 'upcoming' ? confirmedUpcoming : tab === 'waitlist' ? waitlisted : history;

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="container" style={{ paddingTop: 28, paddingBottom: 56 }}>
      {/* Profile Header matching Screenshot 4 */}
      <div className="profile-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div className="avatar-circle">{initials}</div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.6rem', fontWeight: 800 }}>{user?.fullName}</h1>
            <div style={{ opacity: 0.9, fontSize: '0.9rem', marginTop: 2 }}>
              {user?.jobTitle || 'Participant'} • {user?.organization || 'XYZ Events Member'} •{' '}
              {user?.city || 'India'}
            </div>
            <div style={{ opacity: 0.8, fontSize: '0.82rem', marginTop: 4 }}>{user?.email}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn"
            style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }}
            onClick={() => setTab('profile')}
          >
            <Edit3 size={15} /> Edit Profile
          </button>
          <button
            className="btn"
            style={{ background: '#fff', color: '#0f172a' }}
            onClick={onBrowseEvents}
          >
            Browse Events
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="kpi-grid-4">
        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#eef2ff', color: '#5b4fe9' }}>
            <Ticket size={20} />
          </div>
          <div>
            <div className="kpi-value">{confirmedUpcoming.length}</div>
            <div className="kpi-title">Confirmed Bookings</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#fffbeb', color: '#d97706' }}>
            <Clock size={20} />
          </div>
          <div>
            <div className="kpi-value">{waitlisted.length}</div>
            <div className="kpi-title">Waitlisted Events</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="kpi-value">{bookings.filter((b) => b.checkedIn).length}</div>
            <div className="kpi-title">Events Attended</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ background: '#f0f9ff', color: '#0284c7' }}>
            <Bell size={20} />
          </div>
          <div>
            <div className="kpi-value">{notifications.filter((n) => !n.isRead).length}</div>
            <div className="kpi-title">Unread Reminders</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="category-pills" style={{ marginBottom: 20 }}>
        <button className={`pill-btn ${tab === 'upcoming' ? 'active' : ''}`} onClick={() => setTab('upcoming')}>
          Confirmed ({confirmedUpcoming.length})
        </button>
        <button className={`pill-btn ${tab === 'waitlist' ? 'active' : ''}`} onClick={() => setTab('waitlist')}>
          Waitlisted ({waitlisted.length})
        </button>
        <button className={`pill-btn ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          Cancelled / History ({history.length})
        </button>
        <button className={`pill-btn ${tab === 'reminders' ? 'active' : ''}`} onClick={() => setTab('reminders')}>
          Event Reminders ({notifications.length})
        </button>
        <button className={`pill-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
          Profile Settings
        </button>
      </div>

      {tab === 'profile' ? (
        <div className="panel">
          <div className="panel-header">
            <h3>Update Profile Details</h3>
          </div>
          <form onSubmit={handleSaveProfile} className="form-grid">
            <div className="form-field">
              <label>Full Name</label>
              <input
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Organization</label>
              <input
                value={profileForm.organization}
                onChange={(e) => setProfileForm({ ...profileForm, organization: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Job Title</label>
              <input
                value={profileForm.jobTitle}
                onChange={(e) => setProfileForm({ ...profileForm, jobTitle: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Phone Number</label>
              <input
                value={profileForm.phoneNumber}
                onChange={(e) => setProfileForm({ ...profileForm, phoneNumber: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>City</label>
              <input
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
              />
            </div>
            <div className="form-field full">
              <label>Bio</label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              />
            </div>
            <div className="form-field full" style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                Save Profile Changes
              </button>
            </div>
          </form>
        </div>
      ) : tab === 'reminders' ? (
        <div className="panel">
          <div className="panel-header">
            <h3>Event Reminders & Alerts</h3>
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: '#64748b' }}>No reminders or booking alerts yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notifications.map((n) => (
                <div
                  key={n.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    background: n.isRead ? '#fff' : '#f8faff'
                  }}
                >
                  <div>
                    <span className="tag" style={{ marginBottom: 6 }}>
                      {n.type}
                    </span>
                    <div style={{ fontWeight: 700 }}>{n.title}</div>
                    <div style={{ fontSize: '0.85rem', color: '#475569' }}>{n.message}</div>
                  </div>
                  {!n.isRead && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        if (!offlineMode) await notificationsApi.markRead(n.id);
                        setNotifications((prev) =>
                          prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                        );
                      }}
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="panel">
          <div className="panel-header">
            <h3>
              {tab === 'upcoming'
                ? 'Upcoming Confirmed Bookings'
                : tab === 'waitlist'
                ? 'Waitlist Queue'
                : 'Booking History'}
            </h3>
          </div>

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading bookings...</p>
          ) : activeList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 0', color: '#64748b' }}>
              <p style={{ marginBottom: 12 }}>No bookings in this section.</p>
              <button className="btn btn-dark btn-sm" onClick={onBrowseEvents}>
                Explore Upcoming Events
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {activeList.map((b) => (
                <div
                  key={b.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    padding: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 14
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className={`status-badge status-${b.status}`}>
                        {b.status}
                        {b.waitlistPosition ? ` #${b.waitlistPosition}` : ''}
                      </span>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5b4fe9' }}>
                        {b.bookingCode}
                      </span>
                      {b.checkedIn && (
                        <span className="status-badge status-Active">Checked In</span>
                      )}
                    </div>
                    <h4 style={{ margin: '0 0 6px', fontSize: '1.05rem' }}>{b.eventTitle}</h4>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.83rem', color: '#64748b' }}>
                      <span>
                        <Calendar size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {new Date(b.eventStartDateTime).toLocaleString()}
                      </span>
                      <span>
                        <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {b.eventVenue}, {b.eventCity}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => onViewPass(b)}>
                      <Ticket size={14} /> Confirmation Pass
                    </button>
                    {b.status !== 'Cancelled' && (
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleCancelBooking(b)}
                      >
                        <XCircle size={14} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
