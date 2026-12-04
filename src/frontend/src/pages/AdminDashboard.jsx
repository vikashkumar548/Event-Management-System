import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  IndianRupee,
  LayoutDashboard,
  Lock,
  Settings,
  Shield,
  Ticket,
  Unlock,
  UserCheck,
  Users
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function AdminDashboard() {
  const {
    offlineMode,
    adminApi,
    bookingsApi,
    events,
    categories,
    demoUsers,
    setDemoUsers,
    demoBookings,
    demoSettings,
    setDemoSettings,
    showToast
  } = useApp();

  const [tab, setTab] = useState('dashboard'); // dashboard | users | organisers | events | bookings | reports | settings
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [settings, setSettings] = useState([]);
  const [settingEdits, setSettingEdits] = useState({});

  const loadAdminData = useCallback(async () => {
    if (offlineMode) {
      const confirmed = demoBookings.filter((b) => b.status === 'Confirmed');
      const waitlisted = demoBookings.filter((b) => b.status === 'Waitlisted');
      const checkedIn = confirmed.filter((b) => b.checkedIn);
      const revenue = confirmed.reduce((s, b) => s + (b.eventPrice || 0), 0);

      const reports = events.map((ev) => {
        const evConf = confirmed.filter((b) => b.eventId === ev.id).length;
        const evWait = waitlisted.filter((b) => b.eventId === ev.id).length;
        const evCheck = confirmed.filter((b) => b.eventId === ev.id && b.checkedIn).length;
        return {
          eventId: ev.id,
          eventTitle: ev.title,
          organiserName: ev.organiserName,
          startDateTime: ev.startDateTime,
          capacity: ev.capacity,
          confirmedBookings: evConf,
          waitlistedCount: evWait,
          checkedInCount: evCheck,
          attendanceRatePercent: evConf > 0 ? Math.round((evCheck / evConf) * 1000) / 10 : 0
        };
      });

      const catBreak = categories.map((c) => {
        const evIds = new Set(events.filter((e) => e.categoryId === c.id).map((e) => e.id));
        return {
          categoryName: c.name,
          colorHex: c.colorHex,
          eventCount: evIds.size,
          bookingCount: confirmed.filter((b) => evIds.has(b.eventId)).length
        };
      });

      setAnalytics({
        totalUsers: demoUsers.length,
        totalOrganisers: demoUsers.filter((u) => u.roles.includes('EventOrganiser')).length,
        totalParticipants: demoUsers.filter((u) => u.roles.includes('Participant')).length,
        totalEvents: events.length,
        publishedEvents: events.filter((e) => e.status === 'Published').length,
        totalRegistrations: confirmed.length,
        totalWaitlisted: waitlisted.length,
        totalCheckedIn: checkedIn.length,
        totalRevenue: revenue,
        categoryBreakdown: catBreak,
        attendanceReports: reports,
        recentRegistrations: demoBookings.slice(0, 8)
      });
      setUsers(demoUsers);
      setAllBookings(demoBookings);
      setSettings(demoSettings);
      return;
    }

    try {
      const [ana, usrList, bkgList, setList] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getUsers(),
        bookingsApi.getAllBookings(),
        adminApi.getSettings()
      ]);
      setAnalytics(ana);
      setUsers(usrList || []);
      setAllBookings(bkgList || []);
      setSettings(setList || []);
    } catch (err) {
      showToast(err.message || 'Failed to load Super Admin analytics.', 'error');
    }
  }, [offlineMode, adminApi, bookingsApi, events, categories, demoUsers, demoBookings, demoSettings, showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleRoleChange = async (userId, nextRole) => {
    try {
      if (offlineMode) {
        setDemoUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, roles: [nextRole] } : u))
        );
        showToast(`Role updated to ${nextRole}`);
        return;
      }
      await adminApi.updateUserRole(userId, nextRole);
      await loadAdminData();
      showToast(`Role updated to ${nextRole}`);
    } catch (err) {
      showToast(err.message || 'Role update failed.', 'error');
    }
  };

  const handleBlockToggle = async (u) => {
    const nextBlocked = !u.isBlocked;
    try {
      if (offlineMode) {
        setDemoUsers((prev) =>
          prev.map((x) => (x.id === u.id ? { ...x, isBlocked: nextBlocked } : x))
        );
        showToast(nextBlocked ? `${u.fullName} blocked.` : `${u.fullName} unblocked.`);
        return;
      }
      await adminApi.setUserBlocked(u.id, nextBlocked);
      await loadAdminData();
      showToast(nextBlocked ? `${u.fullName} blocked.` : `${u.fullName} unblocked.`);
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    }
  };

  const handleSaveSetting = async (s) => {
    const val = settingEdits[s.key] ?? s.value;
    try {
      if (offlineMode) {
        setDemoSettings((prev) =>
          prev.map((x) => (x.key === s.key ? { ...x, value: val } : x))
        );
        showToast(`Setting '${s.key}' saved.`);
        return;
      }
      await adminApi.upsertSetting({ key: s.key, value: val, description: s.description });
      await loadAdminData();
      showToast(`Setting '${s.key}' saved.`);
    } catch (err) {
      showToast(err.message || 'Failed to save setting.', 'error');
    }
  };

  const exportAttendanceCsv = () => {
    const rows = analytics?.attendanceReports || [];
    const header = 'Event,Organiser,Date,Capacity,Confirmed,Waitlisted,CheckedIn,AttendanceRate%\n';
    const body = rows
      .map(
        (r) =>
          `"${r.eventTitle}","${r.organiserName}","${new Date(r.startDateTime).toLocaleDateString()}",${r.capacity},${r.confirmedBookings},${r.waitlistedCount},${r.checkedInCount},${r.attendanceRatePercent}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xyz-events-attendance-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const displayedUsers =
    tab === 'organisers'
      ? users.filter((u) => u.roles.includes('EventOrganiser'))
      : users;

  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="sidebar-label">Super Admin</div>
        <button
          className={`sidebar-item ${tab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setTab('dashboard')}
        >
          <LayoutDashboard size={17} /> Dashboard
        </button>
        <button
          className={`sidebar-item ${tab === 'events' ? 'active' : ''}`}
          onClick={() => setTab('events')}
        >
          <Calendar size={17} /> All Events
        </button>
        <button
          className={`sidebar-item ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          <Users size={17} /> Users & Roles
        </button>
        <button
          className={`sidebar-item ${tab === 'organisers' ? 'active' : ''}`}
          onClick={() => setTab('organisers')}
        >
          <UserCheck size={17} /> Organisers
        </button>
        <button
          className={`sidebar-item ${tab === 'bookings' ? 'active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          <Ticket size={17} /> All Bookings
        </button>
        <button
          className={`sidebar-item ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          <BarChart3 size={17} /> Attendance Reports
        </button>
        <button
          className={`sidebar-item ${tab === 'settings' ? 'active' : ''}`}
          onClick={() => setTab('settings')}
        >
          <Settings size={17} /> Application Settings
        </button>
      </aside>

      <section className="workspace-main">
        <div className="workspace-header">
          <div>
            <h1>
              {tab === 'dashboard'
                ? 'Executive Dashboard & Analytics'
                : tab === 'users'
                ? 'Manage All Users & Roles'
                : tab === 'organisers'
                ? 'Manage Event Organisers'
                : tab === 'events'
                ? 'All Platform Events'
                : tab === 'bookings'
                ? 'All Platform Bookings'
                : tab === 'reports'
                ? 'Attendance Reports'
                : 'Application Settings'}
            </h1>
            <span style={{ color: '#64748b', fontSize: '0.88rem' }}>
              XYZ Events Pvt. Ltd. — System Governance & Reporting
            </span>
          </div>

          {tab === 'reports' && (
            <button className="btn btn-primary" onClick={exportAttendanceCsv}>
              <Download size={16} /> Export CSV Report
            </button>
          )}
        </div>

        {/* 5 Colorful KPI Cards matching Screenshot 2 */}
        {tab === 'dashboard' && analytics && (
          <>
            <div className="kpi-grid-5">
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#eef2ff', color: '#5b4fe9' }}>
                  <Users size={20} />
                </div>
                <div>
                  <div className="kpi-value">{analytics.totalRegistrations}</div>
                  <div className="kpi-title">Total Registrations</div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <div className="kpi-value">{analytics.totalCheckedIn}</div>
                  <div className="kpi-title">Checked-In</div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#fff7ed', color: '#f97316' }}>
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="kpi-value">{analytics.publishedEvents}</div>
                  <div className="kpi-title">Live Events</div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#f0f9ff', color: '#0ea5e9' }}>
                  <Shield size={20} />
                </div>
                <div>
                  <div className="kpi-value">{analytics.totalUsers}</div>
                  <div className="kpi-title">Platform Users</div>
                </div>
              </div>

              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: '#fdf2f8', color: '#db2777' }}>
                  <IndianRupee size={20} />
                </div>
                <div>
                  <div className="kpi-value">₹{analytics.totalRevenue}</div>
                  <div className="kpi-title">Ticket Revenue</div>
                </div>
              </div>
            </div>

            {/* Registrations Overview Line Chart + Event Schedule */}
            <div className="dashboard-charts-grid">
              <div className="panel">
                <div className="panel-header">
                  <h3>Registrations vs Check-Ins Overview</h3>
                  <span className="tag">Live Metrics</span>
                </div>
                <svg viewBox="0 0 560 190" style={{ width: '100%', height: 190 }}>
                  <line x1="30" y1="155" x2="540" y2="155" stroke="#e2e8f0" />
                  <line x1="30" y1="105" x2="540" y2="105" stroke="#f1f5f9" />
                  <line x1="30" y1="55" x2="540" y2="55" stroke="#f1f5f9" />
                  <polyline
                    fill="none"
                    stroke="#5b4fe9"
                    strokeWidth="3"
                    strokeLinecap="round"
                    points="40,130 130,112 220,95 310,78 400,62 510,36"
                  />
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3"
                    strokeLinecap="round"
                    points="40,145 130,132 220,120 310,104 400,90 510,68"
                  />
                  {['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Now'].map((lbl, idx) => (
                    <text
                      key={lbl}
                      x={40 + idx * 94}
                      y="175"
                      fontSize="11"
                      fill="#64748b"
                    >
                      {lbl}
                    </text>
                  ))}
                </svg>
                <div style={{ display: 'flex', gap: 18, fontSize: '0.8rem', color: '#64748b' }}>
                  <span>
                    <strong style={{ color: '#5b4fe9' }}>●</strong> Registrations ({analytics.totalRegistrations})
                  </span>
                  <span>
                    <strong style={{ color: '#10b981' }}>●</strong> Checked-In ({analytics.totalCheckedIn})
                  </span>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Upcoming Event Schedule</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {events.slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: '#f8fafc',
                        borderLeft: `4px solid ${ev.themeColor || '#5B4FE9'}`
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{ev.title}</div>
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          {new Date(ev.startDateTime).toLocaleDateString()} • {ev.city}
                        </div>
                      </div>
                      <span className={`status-badge status-${ev.status}`}>{ev.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Category Breakdown + Recent Registrations */}
            <div className="dashboard-bottom-grid">
              <div className="panel">
                <div className="panel-header">
                  <h3>Events by Category</h3>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(analytics.categoryBreakdown || []).map((c) => {
                    const maxEvents = Math.max(
                      1,
                      ...(analytics.categoryBreakdown || []).map((x) => x.eventCount)
                    );
                    const pct = Math.round((c.eventCount / maxEvents) * 100);
                    return (
                      <div key={c.categoryName}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 4 }}>
                          <span style={{ fontWeight: 600 }}>{c.categoryName}</span>
                          <span style={{ color: '#64748b' }}>
                            {c.eventCount} events • {c.bookingCount} bookings
                          </span>
                        </div>
                        <div className="seat-bar-track">
                          <div
                            className="seat-bar-fill"
                            style={{ width: `${pct}%`, background: c.colorHex || '#5B4FE9' }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Recent Registrations</h3>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Participant</th>
                        <th>Event</th>
                        <th>Pass Code</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics.recentRegistrations || []).map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{b.participantName}</div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {b.participantEmail}
                            </div>
                          </td>
                          <td>{b.eventTitle}</td>
                          <td>{b.bookingCode}</td>
                          <td>
                            <span className={`status-badge status-${b.status}`}>{b.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Users & Organisers Management */}
        {(tab === 'users' || tab === 'organisers') && (
          <div className="panel">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Organization & City</th>
                    <th>Role</th>
                    <th>Account Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{u.fullName}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{u.email}</div>
                      </td>
                      <td>
                        {u.organization || '—'} • {u.city || '—'}
                      </td>
                      <td>
                        <select
                          style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '6px 8px' }}
                          value={u.roles[0] || 'Participant'}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="SuperAdmin">SuperAdmin</option>
                          <option value="EventOrganiser">EventOrganiser</option>
                          <option value="Participant">Participant</option>
                        </select>
                      </td>
                      <td>
                        <span className={`status-badge ${u.isBlocked ? 'status-Blocked' : 'status-Active'}`}>
                          {u.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${u.isBlocked ? 'btn-primary' : 'btn-danger-outline'}`}
                          onClick={() => handleBlockToggle(u)}
                        >
                          {u.isBlocked ? (
                            <>
                              <Unlock size={13} /> Unblock
                            </>
                          ) : (
                            <>
                              <Lock size={13} /> Block
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View All Events */}
        {tab === 'events' && (
          <div className="panel">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event Title</th>
                    <th>Organiser</th>
                    <th>Date & City</th>
                    <th>Capacity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{ev.title}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{ev.categoryName}</div>
                      </td>
                      <td>{ev.organiserName}</td>
                      <td>
                        {new Date(ev.startDateTime).toLocaleDateString()} • {ev.city}
                      </td>
                      <td>
                        {ev.confirmedCount}/{ev.capacity} ({ev.waitlistedCount} waitlisted)
                      </td>
                      <td>
                        <span className={`status-badge status-${ev.status}`}>{ev.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View All Bookings */}
        {tab === 'bookings' && (
          <div className="panel">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Booking Code</th>
                    <th>Participant</th>
                    <th>Event</th>
                    <th>Booked At</th>
                    <th>Status</th>
                    <th>Check-In</th>
                  </tr>
                </thead>
                <tbody>
                  {allBookings.map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, color: '#5b4fe9' }}>{b.bookingCode}</td>
                      <td>
                        <div>{b.participantName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{b.participantEmail}</div>
                      </td>
                      <td>{b.eventTitle}</td>
                      <td>{new Date(b.bookedAt).toLocaleDateString()}</td>
                      <td>
                        <span className={`status-badge status-${b.status}`}>{b.status}</span>
                      </td>
                      <td>{b.checkedIn ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Attendance Reports */}
        {tab === 'reports' && (
          <div className="panel">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Organiser</th>
                    <th>Capacity</th>
                    <th>Confirmed</th>
                    <th>Waitlisted</th>
                    <th>Checked-In</th>
                    <th>Attendance Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {(analytics?.attendanceReports || []).map((r) => (
                    <tr key={r.eventId}>
                      <td style={{ fontWeight: 700 }}>{r.eventTitle}</td>
                      <td>{r.organiserName}</td>
                      <td>{r.capacity}</td>
                      <td>{r.confirmedBookings}</td>
                      <td>{r.waitlistedCount}</td>
                      <td>{r.checkedInCount}</td>
                      <td>
                        <strong>{r.attendanceRatePercent}%</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Application Settings */}
        {tab === 'settings' && (
          <div className="panel">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Setting Key</th>
                    <th>Description</th>
                    <th>Value</th>
                    <th>Save</th>
                  </tr>
                </thead>
                <tbody>
                  {settings.map((s) => (
                    <tr key={s.key}>
                      <td style={{ fontWeight: 700 }}>{s.key}</td>
                      <td style={{ color: '#64748b' }}>{s.description}</td>
                      <td>
                        <input
                          style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: '7px 10px', width: '100%' }}
                          value={settingEdits[s.key] ?? s.value}
                          onChange={(e) =>
                            setSettingEdits({ ...settingEdits, [s.key]: e.target.value })
                          }
                        />
                      </td>
                      <td>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleSaveSetting(s)}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
