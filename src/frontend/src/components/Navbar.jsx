import React from 'react';
import { Bell, Calendar, LogIn, LogOut, Shield, Sparkles, User } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Navbar({ activePage, setActivePage, onOpenAuth, onOpenNotifications }) {
  const { user, logout, notifications } = useApp();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const primaryRole = user?.roles?.[0];

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <div className="brand" onClick={() => setActivePage('home')}>
          <div className="brand-mark">
            <Calendar size={18} />
          </div>
          <span>EventFlow</span>
          <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
            XYZ Events
          </span>
        </div>

        <nav className="nav-links">
          <button
            className={`nav-link ${activePage === 'home' ? 'active' : ''}`}
            onClick={() => setActivePage('home')}
          >
            Discover
          </button>

          {user && (
            <button
              className={`nav-link ${activePage === 'participant' ? 'active' : ''}`}
              onClick={() => setActivePage('participant')}
            >
              My Bookings & Profile
            </button>
          )}

          {(primaryRole === 'EventOrganiser' || primaryRole === 'SuperAdmin') && (
            <button
              className={`nav-link ${activePage === 'organiser' ? 'active' : ''}`}
              onClick={() => setActivePage('organiser')}
            >
              Organiser Studio
            </button>
          )}

          {primaryRole === 'SuperAdmin' && (
            <button
              className={`nav-link ${activePage === 'admin' ? 'active' : ''}`}
              onClick={() => setActivePage('admin')}
            >
              Admin Dashboard
            </button>
          )}
        </nav>

        <div className="topbar-actions">
          {user ? (
            <>
              <button
                className="icon-btn"
                title="Notifications & Reminders"
                onClick={onOpenNotifications}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="badge-dot">{unreadCount}</span>}
              </button>

              <button
                className="btn btn-outline btn-sm"
                onClick={() => {
                  if (primaryRole === 'SuperAdmin') setActivePage('admin');
                  else if (primaryRole === 'EventOrganiser') setActivePage('organiser');
                  else setActivePage('participant');
                }}
              >
                {primaryRole === 'SuperAdmin' ? (
                  <Shield size={15} />
                ) : primaryRole === 'EventOrganiser' ? (
                  <Sparkles size={15} />
                ) : (
                  <User size={15} />
                )}
                <span>{user.fullName}</span>
                <span className="tag" style={{ padding: '2px 7px', fontSize: '0.68rem' }}>
                  {primaryRole}
                </span>
              </button>

              <button className="icon-btn" title="Logout" onClick={logout}>
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <button className="btn btn-dark" onClick={onOpenAuth}>
              <LogIn size={16} />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
