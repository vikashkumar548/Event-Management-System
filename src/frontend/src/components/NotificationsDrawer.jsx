import React from 'react';
import { Bell, Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function NotificationsDrawer({ onClose }) {
  const { notifications, setNotifications, notificationsApi, offlineMode } = useApp();

  const handleMarkRead = async (id) => {
    if (!offlineMode) {
      try {
        await notificationsApi.markRead(id);
      } catch {
        // ignore
      }
    }
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="#5b4fe9" />
            <h3 style={{ margin: 0 }}>Notifications & Event Reminders</h3>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {notifications.length === 0 ? (
          <p style={{ color: '#64748b', textAlign: 'center', padding: '24px 0' }}>
            No notifications yet. Book an event to receive confirmations & reminders.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: 14,
                  background: n.isRead ? '#fff' : '#f5f7ff'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <span className="tag" style={{ marginBottom: 6 }}>
                      {n.type}
                    </span>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{n.title}</div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#475569' }}>
                      {n.message}
                    </p>
                  </div>
                  {!n.isRead && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => handleMarkRead(n.id)}
                      title="Mark as read"
                    >
                      <Check size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
