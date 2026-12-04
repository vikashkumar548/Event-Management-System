import React, { useState } from 'react';
import { Calendar, Clock, Globe, MapPin, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function EventDetailModal({ event, onClose, onRequireAuth, onBooked }) {
  const { user, bookEvent, showToast } = useApp();
  const [submitting, setSubmitting] = useState(false);

  if (!event) return null;

  const isFull = event.availableSeats <= 0;

  const handleBook = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const booking = await bookEvent(event.id);
      onBooked?.(booking);
      onClose();
    } catch (err) {
      showToast(err.message || 'Booking failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            borderRadius: 12,
            padding: '22px 24px',
            background: `linear-gradient(135deg, ${event.themeColor || '#5B4FE9'}, #0f172a)`,
            color: '#fff',
            marginBottom: 18,
            position: 'relative'
          }}
        >
          <button
            className="icon-btn"
            style={{ position: 'absolute', top: 14, right: 14 }}
            onClick={onClose}
          >
            <X size={16} />
          </button>
          <span className="spotlight-badge">{event.categoryName}</span>
          <h2 style={{ margin: '12px 0 6px', fontSize: '1.5rem' }}>{event.title}</h2>
          <div style={{ fontSize: '0.86rem', opacity: 0.9 }}>
            Organised by {event.organiserName}
          </div>
        </div>

        <p style={{ color: '#475569', lineHeight: 1.65, marginTop: 0 }}>{event.description}</p>

        <div className="form-grid" style={{ marginBottom: 20 }}>
          <div className="kpi-card">
            <Calendar size={18} color="#5b4fe9" />
            <div>
              <div className="kpi-title">Date</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                {new Date(event.startDateTime).toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <Clock size={18} color="#0ea5e9" />
            <div>
              <div className="kpi-title">Time</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                {new Date(event.startDateTime).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <MapPin size={18} color="#f97316" />
            <div>
              <div className="kpi-title">Venue & Mode</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                {event.venue} ({event.city}) • {event.mode}
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <Users size={18} color="#10b981" />
            <div>
              <div className="kpi-title">Seat Availability</div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                {event.availableSeats} / {event.capacity} seats left
                {event.waitlistedCount > 0 ? ` (${event.waitlistedCount} waitlisted)` : ''}
              </div>
            </div>
          </div>
        </div>

        {event.meetingUrl && (
          <div className="tag" style={{ marginBottom: 18 }}>
            <Globe size={14} /> Virtual Link provided after booking confirmation
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Registration Fee</div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>
              {event.price === 0 ? 'Free' : `₹${event.price}`}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-outline" onClick={onClose}>
              Close
            </button>
            <button className="btn btn-dark" onClick={handleBook} disabled={submitting}>
              {submitting
                ? 'Processing...'
                : isFull
                ? 'Join Waitlist'
                : 'Confirm Booking'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
