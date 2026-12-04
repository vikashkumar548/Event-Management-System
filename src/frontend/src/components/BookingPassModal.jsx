import React from 'react';
import { CheckCircle2, Clock, MapPin, Printer, QrCode, X } from 'lucide-react';

export default function BookingPassModal({ booking, onClose }) {
  if (!booking) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={20} color="#10b981" />
            <h3 style={{ margin: 0 }}>Booking Confirmation Pass</h3>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            border: '2px dashed #cbd5e1',
            borderRadius: 16,
            padding: 20,
            background: '#f8fafc'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className={`status-badge status-${booking.status}`}>
              {booking.status}
              {booking.waitlistPosition ? ` #${booking.waitlistPosition}` : ''}
            </span>
            <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#5b4fe9' }}>
              {booking.bookingCode}
            </span>
          </div>

          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem' }}>{booking.eventTitle}</h2>
          <div style={{ display: 'grid', gap: 6, fontSize: '0.86rem', color: '#475569', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={14} />
              {new Date(booking.eventStartDateTime).toLocaleString()}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <MapPin size={14} />
              {booking.eventVenue}, {booking.eventCity} ({booking.eventMode})
            </div>
          </div>

          <div
            style={{
              background: '#fff',
              borderRadius: 12,
              padding: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              border: '1px solid #e2e8f0'
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>ATTENDEE</div>
              <div style={{ fontWeight: 700 }}>{booking.participantName}</div>
              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{booking.participantEmail}</div>
            </div>
            <div style={{ textAlign: 'center', color: '#0f172a' }}>
              <QrCode size={44} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
          <button className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={15} /> Print Pass
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
