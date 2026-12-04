import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  adminApi,
  authApi,
  bookingsApi,
  eventsApi,
  getStoredAuth,
  notificationsApi,
  setStoredAuth
} from '../api/client';
import {
  DEMO_BOOKINGS,
  DEMO_CATEGORIES,
  DEMO_EVENTS,
  DEMO_NOTIFICATIONS,
  DEMO_SETTINGS,
  DEMO_USERS
} from '../api/demoStore';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const initialAuth = getStoredAuth();
  const [user, setUser] = useState(initialAuth.user);
  const [token, setToken] = useState(initialAuth.token);
  const [offlineMode, setOfflineMode] = useState(false);
  const [apiUnreachable, setApiUnreachable] = useState(false);
  const [toast, setToast] = useState(null);

  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Offline preview mutable state
  const [demoUsers, setDemoUsers] = useState(DEMO_USERS);
  const [demoBookings, setDemoBookings] = useState(DEMO_BOOKINGS);
  const [demoSettings, setDemoSettings] = useState(DEMO_SETTINGS);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3600);
  }, []);

  const loadPublicData = useCallback(async () => {
    if (offlineMode) {
      return;
    }
    try {
      const [evList, catList] = await Promise.all([
        eventsApi.getEvents({ includeAllStatuses: user?.roles?.includes('SuperAdmin') }),
        eventsApi.getCategories()
      ]);
      setEvents(evList || []);
      setCategories(catList || []);
      setApiUnreachable(false);
    } catch {
      setApiUnreachable(true);
      setEvents(DEMO_EVENTS.filter((e) => e.status === 'Published'));
      setCategories(DEMO_CATEGORIES);
    }
  }, [offlineMode, user]);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    if (offlineMode) {
      setNotifications(DEMO_NOTIFICATIONS);
      return;
    }
    try {
      const list = await notificationsApi.getMine();
      setNotifications(list || []);
    } catch {
      // Ignore if offline
    }
  }, [offlineMode, user]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const enableOfflinePreview = useCallback(() => {
    setOfflineMode(true);
    setApiUnreachable(false);
    setEvents(DEMO_EVENTS);
    setCategories(DEMO_CATEGORIES);
    showToast('Offline UI Preview enabled. All 3 role portals are ready to explore!');
  }, [showToast]);

  const login = async (email, password) => {
    if (offlineMode) {
      const matched = demoUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!matched) throw new Error('In Offline Preview, use one of the demo emails shown below.');
      if (matched.isBlocked) throw new Error('Your account has been blocked by the administrator.');
      setUser(matched);
      setToken('offline-preview-token');
      setNotifications(DEMO_NOTIFICATIONS);
      showToast(`Signed in as ${matched.fullName} (${matched.roles[0]})`);
      return matched;
    }
    const res = await authApi.login({ email, password });
    setStoredAuth(res.token, res.user);
    setToken(res.token);
    setUser(res.user);
    showToast(`Welcome back, ${res.user.fullName}!`);
    return res.user;
  };

  const register = async (payload) => {
    if (offlineMode) {
      const created = {
        id: `u-${Date.now()}`,
        fullName: payload.fullName,
        email: payload.email,
        organization: payload.organization || 'XYZ Events Guest',
        jobTitle: 'Member',
        phoneNumber: payload.phoneNumber || '',
        city: payload.city || 'Bengaluru',
        bio: '',
        isBlocked: false,
        roles: [payload.role || 'Participant'],
        createdAt: new Date().toISOString()
      };
      setDemoUsers((prev) => [created, ...prev]);
      setUser(created);
      setToken('offline-preview-token');
      showToast('Account created in Offline Preview!');
      return created;
    }
    const res = await authApi.register(payload);
    setStoredAuth(res.token, res.user);
    setToken(res.token);
    setUser(res.user);
    showToast('Registration successful!');
    return res.user;
  };

  const logout = async () => {
    if (!offlineMode && token) {
      try {
        await authApi.logout();
      } catch {
        // Stateless JWT logout
      }
    }
    setStoredAuth(null, null);
    setToken(null);
    setUser(null);
    setNotifications([]);
    showToast('Logged out successfully.');
  };

  const updateProfile = async (payload) => {
    if (offlineMode) {
      const updated = { ...user, ...payload };
      setUser(updated);
      setDemoUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      showToast('Profile updated.');
      return updated;
    }
    const updated = await authApi.updateProfile(payload);
    setStoredAuth(token, updated);
    setUser(updated);
    showToast('Profile updated.');
    return updated;
  };

  const bookEvent = async (eventId) => {
    if (offlineMode) {
      const ev = events.find((e) => e.id === eventId);
      if (!ev) throw new Error('Event not found');
      const existing = demoBookings.find(
        (b) => b.eventId === eventId && b.participantId === user.id && b.status !== 'Cancelled'
      );
      if (existing) throw new Error(`You already have an active (${existing.status}) booking.`);

      const isFull = ev.availableSeats <= 0;
      const status = isFull ? 'Waitlisted' : 'Confirmed';
      const waitlistPos = isFull
        ? demoBookings.filter((b) => b.eventId === eventId && b.status === 'Waitlisted').length + 1
        : null;

      const created = {
        id: Date.now(),
        eventId,
        eventTitle: ev.title,
        eventVenue: ev.venue,
        eventCity: ev.city,
        eventMode: ev.mode,
        eventStartDateTime: ev.startDateTime,
        eventEndDateTime: ev.endDateTime,
        eventPrice: ev.price,
        participantId: user.id,
        participantName: user.fullName,
        participantEmail: user.email,
        bookingCode: `XYZ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        status,
        waitlistPosition: waitlistPos,
        checkedIn: false,
        checkedInAt: null,
        bookedAt: new Date().toISOString(),
        cancelledAt: null
      };
      setDemoBookings((prev) => [created, ...prev]);
      setEvents((prev) =>
        prev.map((item) =>
          item.id === eventId
            ? {
                ...item,
                confirmedCount: status === 'Confirmed' ? item.confirmedCount + 1 : item.confirmedCount,
                waitlistedCount: status === 'Waitlisted' ? item.waitlistedCount + 1 : item.waitlistedCount,
                availableSeats: status === 'Confirmed' ? Math.max(0, item.availableSeats - 1) : item.availableSeats
              }
            : item
        )
      );
      setNotifications((prev) => [
        {
          id: Date.now(),
          eventId,
          type: 'BookingConfirmation',
          title: status === 'Confirmed' ? `Booking Confirmed: ${ev.title}` : `Waitlisted (#${waitlistPos}): ${ev.title}`,
          message: `Reference code: ${created.bookingCode}`,
          isRead: false,
          createdAt: new Date().toISOString()
        },
        ...prev
      ]);
      showToast(status === 'Confirmed' ? 'Seat booked & confirmed!' : `Event full — added to Waitlist (#${waitlistPos}).`);
      return created;
    }

    const res = await bookingsApi.bookEvent(eventId);
    await Promise.all([loadPublicData(), loadNotifications()]);
    showToast(
      res.status === 'Confirmed'
        ? 'Seat booked & confirmed!'
        : `Event full — joined Waitlist (#${res.waitlistPosition}).`
    );
    return res;
  };

  const value = {
    user,
    token,
    offlineMode,
    apiUnreachable,
    enableOfflinePreview,
    events,
    setEvents,
    categories,
    setCategories,
    notifications,
    setNotifications,
    demoUsers,
    setDemoUsers,
    demoBookings,
    setDemoBookings,
    demoSettings,
    setDemoSettings,
    toast,
    showToast,
    loadPublicData,
    loadNotifications,
    login,
    register,
    logout,
    updateProfile,
    bookEvent,
    eventsApi,
    bookingsApi,
    adminApi,
    authApi,
    notificationsApi
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
