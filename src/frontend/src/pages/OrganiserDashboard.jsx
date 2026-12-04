import React, { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  FolderKanban,
  Layers,
  PlusCircle,
  Send,
  Trash2,
  Users,
  XCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const emptyEventForm = {
  title: '',
  description: '',
  categoryId: 1,
  mode: 'InPerson',
  venue: '',
  city: 'Bengaluru',
  meetingUrl: '',
  startDateTime: '',
  endDateTime: '',
  capacity: 100,
  price: 0,
  themeColor: '#5B4FE9',
  isFeatured: false,
  publishImmediately: true
};

export default function OrganiserDashboard() {
  const {
    user,
    offlineMode,
    events,
    setEvents,
    categories,
    setCategories,
    eventsApi,
    bookingsApi,
    notificationsApi,
    demoBookings,
    setDemoBookings,
    loadPublicData,
    showToast
  } = useApp();

  const [section, setSection] = useState('events'); // events | create | categories | participants
  const [myEvents, setMyEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [eventBookings, setEventBookings] = useState([]);

  // 3-step Wizard state (matching Screenshot 3)
  const [wizardStep, setWizardStep] = useState(1);
  const [editingEventId, setEditingEventId] = useState(null);
  const [form, setForm] = useState(emptyEventForm);

  // Category creation state
  const [newCat, setNewCat] = useState({ name: '', description: '', colorHex: '#5B4FE9' });

  const loadMyEvents = useCallback(async () => {
    if (offlineMode) {
      const list = events.filter((e) => e.organiserId === user.id || user.roles.includes('SuperAdmin'));
      setMyEvents(list);
      if (!selectedEventId && list.length > 0) setSelectedEventId(list[0].id);
      return;
    }
    try {
      const list = await eventsApi.getMyEvents();
      setMyEvents(list || []);
      if (!selectedEventId && list?.length > 0) setSelectedEventId(list[0].id);
    } catch (err) {
      showToast(err.message || 'Failed to load organiser events.', 'error');
    }
  }, [offlineMode, events, user, eventsApi, selectedEventId, showToast]);

  const loadEventBookings = useCallback(async () => {
    if (!selectedEventId) return;
    if (offlineMode) {
      setEventBookings(demoBookings.filter((b) => b.eventId === Number(selectedEventId)));
      return;
    }
    try {
      const list = await bookingsApi.getEventBookings(selectedEventId);
      setEventBookings(list || []);
    } catch (err) {
      showToast(err.message || 'Failed to load event participants.', 'error');
    }
  }, [selectedEventId, offlineMode, demoBookings, bookingsApi, showToast]);

  useEffect(() => {
    loadMyEvents();
  }, [loadMyEvents]);

  useEffect(() => {
    if (section === 'participants') {
      loadEventBookings();
    }
  }, [section, loadEventBookings]);

  const startCreateWizard = () => {
    const start = new Date(Date.now() + 7 * 86400000);
    const end = new Date(start.getTime() + 3600000 * 4);
    setEditingEventId(null);
    setForm({
      ...emptyEventForm,
      categoryId: categories[0]?.id || 1,
      startDateTime: start.toISOString().slice(0, 16),
      endDateTime: end.toISOString().slice(0, 16)
    });
    setWizardStep(1);
    setSection('create');
  };

  const startEditWizard = (ev) => {
    setEditingEventId(ev.id);
    setForm({
      title: ev.title,
      description: ev.description,
      categoryId: ev.categoryId,
      mode: ev.mode,
      venue: ev.venue,
      city: ev.city,
      meetingUrl: ev.meetingUrl || '',
      startDateTime: ev.startDateTime.slice(0, 16),
      endDateTime: ev.endDateTime.slice(0, 16),
      capacity: ev.capacity,
      price: ev.price,
      themeColor: ev.themeColor || '#5B4FE9',
      isFeatured: ev.isFeatured,
      publishImmediately: ev.status === 'Published'
    });
    setWizardStep(1);
    setSection('create');
  };

  const handleSaveEvent = async () => {
    const modeMap = { InPerson: 0, Virtual: 1, Hybrid: 2 };
    const payload = {
      title: form.title,
      description: form.description,
      categoryId: Number(form.categoryId),
      mode: modeMap[form.mode] ?? 0,
      venue: form.venue,
      city: form.city,
      meetingUrl: form.meetingUrl || null,
      startDateTime: new Date(form.startDateTime).toISOString(),
      endDateTime: new Date(form.endDateTime).toISOString(),
      capacity: Number(form.capacity),
      price: Number(form.price),
      bannerUrl: null,
      themeColor: form.themeColor,
      isFeatured: form.isFeatured,
      publishImmediately: form.publishImmediately
    };

    try {
      if (offlineMode) {
        const cat = categories.find((c) => c.id === Number(form.categoryId));
        if (editingEventId) {
          setEvents((prev) =>
            prev.map((e) =>
              e.id === editingEventId
                ? {
                    ...e,
                    ...form,
                    categoryId: Number(form.categoryId),
                    categoryName: cat?.name || e.categoryName,
                    capacity: Number(form.capacity),
                    price: Number(form.price),
                    availableSeats: Math.max(0, Number(form.capacity) - e.confirmedCount)
                  }
                : e
            )
          );
          showToast('Event updated.');
        } else {
          const newEv = {
            id: Date.now(),
            title: form.title,
            description: form.description,
            categoryId: Number(form.categoryId),
            categoryName: cat?.name || 'General',
            categoryColor: cat?.colorHex || '#5B4FE9',
            organiserId: user.id,
            organiserName: user.fullName,
            mode: form.mode,
            venue: form.venue,
            city: form.city,
            meetingUrl: form.meetingUrl,
            startDateTime: payload.startDateTime,
            endDateTime: payload.endDateTime,
            capacity: Number(form.capacity),
            confirmedCount: 0,
            waitlistedCount: 0,
            availableSeats: Number(form.capacity),
            checkedInCount: 0,
            price: Number(form.price),
            themeColor: form.themeColor,
            isFeatured: form.isFeatured,
            status: form.publishImmediately ? 'Published' : 'Draft',
            createdAt: new Date().toISOString()
          };
          setEvents((prev) => [newEv, ...prev]);
          showToast(form.publishImmediately ? 'Event created & published!' : 'Event saved as draft.');
        }
        setSection('events');
        return;
      }

      if (editingEventId) {
        await eventsApi.updateEvent(editingEventId, payload);
        showToast('Event updated.');
      } else {
        await eventsApi.createEvent(payload);
        showToast(form.publishImmediately ? 'Event created & published!' : 'Event saved as draft.');
      }
      await Promise.all([loadPublicData(), loadMyEvents()]);
      setSection('events');
    } catch (err) {
      showToast(err.message || 'Could not save event.', 'error');
    }
  };

  const handleLifecycle = async (ev, action) => {
    try {
      if (offlineMode) {
        if (action === 'delete') {
          setEvents((prev) => prev.filter((x) => x.id !== ev.id));
          showToast('Event deleted.');
        } else {
          const nextStatus = action === 'publish' ? 'Published' : 'Cancelled';
          setEvents((prev) => prev.map((x) => (x.id === ev.id ? { ...x, status: nextStatus } : x)));
          showToast(`Event ${nextStatus.toLowerCase()}.`);
        }
        return;
      }
      if (action === 'publish') await eventsApi.publishEvent(ev.id);
      else if (action === 'cancel') await eventsApi.cancelEvent(ev.id);
      else if (action === 'delete') await eventsApi.deleteEvent(ev.id);
      await Promise.all([loadPublicData(), loadMyEvents()]);
      showToast(`Event ${action}ed successfully.`);
    } catch (err) {
      showToast(err.message || `Failed to ${action} event.`, 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      if (offlineMode) {
        setCategories((prev) => [
          ...prev,
          { id: Date.now(), ...newCat, eventCount: 0 }
        ]);
        setNewCat({ name: '', description: '', colorHex: '#5B4FE9' });
        showToast('Category added.');
        return;
      }
      await eventsApi.createCategory(newCat);
      setNewCat({ name: '', description: '', colorHex: '#5B4FE9' });
      await loadPublicData();
      showToast('Category added.');
    } catch (err) {
      showToast(err.message || 'Failed to add category.', 'error');
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      if (offlineMode) {
        setCategories((prev) => prev.filter((c) => c.id !== catId));
        showToast('Category deleted.');
        return;
      }
      await eventsApi.deleteCategory(catId);
      await loadPublicData();
      showToast('Category deleted.');
    } catch (err) {
      showToast(err.message || 'Could not delete category.', 'error');
    }
  };

  const handleToggleAttendance = async (booking) => {
    const next = !booking.checkedIn;
    try {
      if (offlineMode) {
        setDemoBookings((prev) =>
          prev.map((b) =>
            b.id === booking.id
              ? { ...b, checkedIn: next, checkedInAt: next ? new Date().toISOString() : null }
              : b
          )
        );
        showToast(next ? 'Participant checked in!' : 'Check-in reverted.');
        return;
      }
      await bookingsApi.markAttendance(booking.id, next);
      await loadEventBookings();
      showToast(next ? 'Participant checked in!' : 'Check-in reverted.');
    } catch (err) {
      showToast(err.message || 'Failed to update attendance.', 'error');
    }
  };

  const handlePromoteWaitlist = async (booking) => {
    try {
      if (offlineMode) {
        setDemoBookings((prev) =>
          prev.map((b) =>
            b.id === booking.id ? { ...b, status: 'Confirmed', waitlistPosition: null } : b
          )
        );
        showToast('Participant promoted from waitlist.');
        return;
      }
      await bookingsApi.promoteWaitlist(booking.id);
      await Promise.all([loadEventBookings(), loadMyEvents()]);
      showToast('Participant promoted from waitlist.');
    } catch (err) {
      showToast(err.message || 'Failed to promote.', 'error');
    }
  };

  const handleSendReminders = async () => {
    try {
      if (offlineMode) {
        showToast('Event reminders dispatched to confirmed participants (Offline Preview).');
        return;
      }
      const res = await notificationsApi.sendReminders();
      showToast(res.message || 'Reminders sent!');
    } catch (err) {
      showToast(err.message || 'Could not send reminders.', 'error');
    }
  };

  const selectedEvent = myEvents.find((e) => e.id === Number(selectedEventId));

  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="sidebar-label">Organiser Studio</div>
        <button
          className={`sidebar-item orange ${section === 'events' ? 'active' : ''}`}
          onClick={() => setSection('events')}
        >
          <FolderKanban size={17} /> My Events
        </button>
        <button
          className={`sidebar-item orange ${section === 'create' ? 'active' : ''}`}
          onClick={startCreateWizard}
        >
          <PlusCircle size={17} /> Create Event
        </button>
        <button
          className={`sidebar-item orange ${section === 'categories' ? 'active' : ''}`}
          onClick={() => setSection('categories')}
        >
          <Layers size={17} /> Event Categories
        </button>
        <button
          className={`sidebar-item orange ${section === 'participants' ? 'active' : ''}`}
          onClick={() => setSection('participants')}
        >
          <Users size={17} /> Participants & Attendance
        </button>
      </aside>

      <section className="workspace-main">
        <div className="workspace-header">
          <div>
            <h1>
              {section === 'create'
                ? editingEventId
                  ? 'Edit Event Wizard'
                  : 'Create Event Wizard'
                : section === 'categories'
                ? 'Manage Event Categories'
                : section === 'participants'
                ? 'Participants, Waitlist & Attendance'
                : 'Organiser Event Overview'}
            </h1>
            <span style={{ color: '#64748b', fontSize: '0.88rem' }}>
              Manage XYZ Events lifecycle, seat capacity, waitlists, and live check-ins
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-outline" onClick={handleSendReminders}>
              <BellRing size={16} /> Send Upcoming Reminders
            </button>
            <button className="btn btn-orange" onClick={startCreateWizard}>
              <PlusCircle size={16} /> New Event
            </button>
          </div>
        </div>

        {/* Overview KPIs */}
        {section === 'events' && (
          <>
            <div className="kpi-grid-4">
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#fff7ed', color: '#f97316' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="kpi-value">{myEvents.length}</div>
                  <div className="kpi-title">Total Events</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <div className="kpi-value">
                    {myEvents.filter((e) => e.status === 'Published').length}
                  </div>
                  <div className="kpi-title">Published</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#eef2ff', color: '#5b4fe9' }}>
                  <Users size={20} />
                </div>
                <div>
                  <div className="kpi-value">
                    {myEvents.reduce((acc, e) => acc + e.confirmedCount, 0)}
                  </div>
                  <div className="kpi-title">Confirmed Seats</div>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#f0f9ff', color: '#0284c7' }}>
                  <Check size={20} />
                </div>
                <div>
                  <div className="kpi-value">
                    {myEvents.reduce((acc, e) => acc + e.availableSeats, 0)}
                  </div>
                  <div className="kpi-title">Available Seats Left</div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3>Your Events & Seat Tracker</h3>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Schedule</th>
                      <th>Seats (Conf / Cap)</th>
                      <th>Waitlist</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{ev.title}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                            {ev.categoryName} • {ev.city} ({ev.mode})
                          </div>
                        </td>
                        <td>{new Date(ev.startDateTime).toLocaleDateString()}</td>
                        <td>
                          <strong>{ev.confirmedCount}</strong> / {ev.capacity}{' '}
                          <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                            ({ev.availableSeats} left)
                          </span>
                        </td>
                        <td>{ev.waitlistedCount}</td>
                        <td>
                          <span className={`status-badge status-${ev.status}`}>{ev.status}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => startEditWizard(ev)}
                              title="Edit"
                            >
                              <Edit3 size={13} />
                            </button>
                            {ev.status === 'Draft' && (
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleLifecycle(ev, 'publish')}
                              >
                                <Send size={13} /> Publish
                              </button>
                            )}
                            {ev.status !== 'Cancelled' && (
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => handleLifecycle(ev, 'cancel')}
                                title="Cancel Event"
                              >
                                <XCircle size={13} />
                              </button>
                            )}
                            <button
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => handleLifecycle(ev, 'delete')}
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* 3-Step Create Event Wizard (Screenshot 3 Match) */}
        {section === 'create' && (
          <div className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Event Details</h3>
              <span style={{ fontWeight: 800, color: '#f97316' }}>Step-0{wizardStep}/03</span>
            </div>

            <div className="wizard-stepper">
              <div className={`wizard-step ${wizardStep === 1 ? 'active' : 'done'}`}>
                <span className="step-circle">1</span>
                <span>Event Detail</span>
              </div>
              <div className={`wizard-step ${wizardStep === 2 ? 'active' : wizardStep > 2 ? 'done' : ''}`}>
                <span className="step-circle">2</span>
                <span>Schedule, Theme & Capacity</span>
              </div>
              <div className={`wizard-step ${wizardStep === 3 ? 'active' : ''}`}>
                <span className="step-circle">3</span>
                <span>Review & Publish</span>
              </div>
            </div>

            {wizardStep === 1 && (
              <div className="form-grid">
                <div className="form-field full">
                  <label>Event Name *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Cloud Architecture Summit 2026"
                  />
                </div>
                <div className="form-field">
                  <label>Category *</label>
                  <select
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Event Mode *</label>
                  <select
                    value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value })}
                  >
                    <option value="InPerson">In-Person</option>
                    <option value="Virtual">Virtual</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Event Venue *</label>
                  <input
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="Auditorium / Online Stream"
                  />
                </div>
                <div className="form-field">
                  <label>City *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Bengaluru / Remote"
                  />
                </div>
                <div className="form-field full">
                  <label>Description *</label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Describe agenda, target audience, and takeaways..."
                  />
                </div>
              </div>
            )}

            {wizardStep === 2 && (
              <div className="form-grid">
                <div className="form-field">
                  <label>Start Date & Time *</label>
                  <input
                    type="datetime-local"
                    value={form.startDateTime}
                    onChange={(e) => setForm({ ...form, startDateTime: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>End Date & Time *</label>
                  <input
                    type="datetime-local"
                    value={form.endDateTime}
                    onChange={(e) => setForm({ ...form, endDateTime: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Total Seat Capacity *</label>
                  <input
                    type="number"
                    min={1}
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Ticket Price (₹ — 0 for Free)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Theme Accent Color</label>
                  <input
                    type="color"
                    style={{ height: 42, padding: 4 }}
                    value={form.themeColor}
                    onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                  />
                </div>
                <div className="form-field">
                  <label>Meeting URL (for Virtual / Hybrid)</label>
                  <input
                    value={form.meetingUrl}
                    onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })}
                    placeholder="https://meet.xyzevents.com/..."
                  />
                </div>
                <div className="form-field full" style={{ flexDirection: 'row', gap: 20, alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    />
                    Feature in Home Page Spotlight
                  </label>
                  {!editingEventId && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={form.publishImmediately}
                        onChange={(e) => setForm({ ...form, publishImmediately: e.target.checked })}
                      />
                      Publish immediately (uncheck to save as Draft)
                    </label>
                  )}
                </div>
              </div>
            )}

            {wizardStep === 3 && (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20 }}>
                <h3 style={{ marginTop: 0 }}>{form.title || 'Untitled Event'}</h3>
                <p style={{ color: '#475569' }}>{form.description}</p>
                <div className="tag-row" style={{ marginBottom: 12 }}>
                  <span className="tag">{form.mode}</span>
                  <span className="tag">
                    {form.venue}, {form.city}
                  </span>
                  <span className="tag">Capacity: {form.capacity} seats</span>
                  <span className="tag">{Number(form.price) === 0 ? 'Free' : `₹${form.price}`}</span>
                </div>
                <div style={{ fontSize: '0.86rem', color: '#64748b' }}>
                  Schedule: {form.startDateTime} → {form.endDateTime}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => (wizardStep > 1 ? setWizardStep(wizardStep - 1) : setSection('events'))}
              >
                {wizardStep > 1 ? 'Previous Step' : 'Cancel'}
              </button>

              {wizardStep < 3 ? (
                <button
                  type="button"
                  className="btn btn-orange"
                  onClick={() => {
                    if (wizardStep === 1 && (!form.title.trim() || !form.venue.trim())) {
                      showToast('Please enter Event Name and Venue.', 'error');
                      return;
                    }
                    setWizardStep(wizardStep + 1);
                  }}
                >
                  Next Step
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={handleSaveEvent}>
                  {editingEventId
                    ? 'Save Changes'
                    : form.publishImmediately
                    ? 'Create & Publish Event'
                    : 'Save as Draft'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Categories Management */}
        {section === 'categories' && (
          <div className="dashboard-bottom-grid">
            <div className="panel">
              <div className="panel-header">
                <h3>Add Event Category</h3>
              </div>
              <form onSubmit={handleCreateCategory} className="form-grid">
                <div className="form-field full">
                  <label>Category Name</label>
                  <input
                    required
                    value={newCat.name}
                    onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                    placeholder="e.g. Executive Roundtable"
                  />
                </div>
                <div className="form-field full">
                  <label>Description</label>
                  <input
                    value={newCat.description}
                    onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
                    placeholder="Short category summary"
                  />
                </div>
                <div className="form-field full">
                  <label>Tag Color</label>
                  <input
                    type="color"
                    style={{ height: 42, padding: 4 }}
                    value={newCat.colorHex}
                    onChange={(e) => setNewCat({ ...newCat, colorHex: e.target.value })}
                  />
                </div>
                <div className="form-field full">
                  <button type="submit" className="btn btn-primary">
                    Create Category
                  </button>
                </div>
              </form>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3>Existing Categories</h3>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Events</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: 4,
                                background: c.colorHex
                              }}
                            />
                            <div>
                              <div style={{ fontWeight: 700 }}>{c.name}</div>
                              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                                {c.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{c.eventCount}</td>
                        <td>
                          <button
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleDeleteCategory(c.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Participants, Waitlist & Check-In Attendance */}
        {section === 'participants' && (
          <div className="panel">
            <div className="panel-header" style={{ flexWrap: 'wrap' }}>
              <h3>Participant Roster & Attendance Check-In</h3>
              <select
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 9,
                  padding: '8px 12px',
                  fontWeight: 600
                }}
                value={selectedEventId || ''}
                onChange={(e) => setSelectedEventId(Number(e.target.value))}
              >
                {myEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({ev.confirmedCount}/{ev.capacity})
                  </option>
                ))}
              </select>
            </div>

            {selectedEvent && (
              <div className="tag-row" style={{ marginBottom: 16 }}>
                <span className="tag">Available Seats: {selectedEvent.availableSeats}</span>
                <span className="tag">Confirmed: {selectedEvent.confirmedCount}</span>
                <span className="tag">Waitlisted: {selectedEvent.waitlistedCount}</span>
                <span className="tag">Checked-In: {selectedEvent.checkedInCount}</span>
              </div>
            )}

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Pass Code</th>
                    <th>Status</th>
                    <th>Attendance</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {eventBookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>
                        No bookings for this event yet.
                      </td>
                    </tr>
                  ) : (
                    eventBookings.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{b.participantName}</div>
                          <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                            {b.participantEmail}
                          </div>
                        </td>
                        <td>{b.bookingCode}</td>
                        <td>
                          <span className={`status-badge status-${b.status}`}>
                            {b.status}
                            {b.waitlistPosition ? ` #${b.waitlistPosition}` : ''}
                          </span>
                        </td>
                        <td>
                          {b.checkedIn ? (
                            <span className="status-badge status-Active">Checked In</span>
                          ) : (
                            <span style={{ color: '#64748b', fontSize: '0.82rem' }}>Pending</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {b.status === 'Confirmed' && (
                              <button
                                className={`btn btn-sm ${b.checkedIn ? 'btn-outline' : 'btn-primary'}`}
                                onClick={() => handleToggleAttendance(b)}
                              >
                                {b.checkedIn ? 'Undo Check-In' : 'Mark Attendance'}
                              </button>
                            )}
                            {b.status === 'Waitlisted' && (
                              <button
                                className="btn btn-orange btn-sm"
                                onClick={() => handlePromoteWaitlist(b)}
                              >
                                Promote Seat
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
