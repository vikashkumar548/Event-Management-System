import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  LayoutGrid,
  List,
  MapPin,
  Search,
  Sparkles,
  Users
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function HomePage({ onSelectEvent, onQuickBook }) {
  const { events, categories } = useApp();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('All');
  const [mode, setMode] = useState('All');
  const [priceFilter, setPriceFilter] = useState('All');
  const [categoryId, setCategoryId] = useState('All');
  const [viewType, setViewType] = useState('grid');

  const publishedEvents = useMemo(
    () => events.filter((e) => e.status === 'Published'),
    [events]
  );

  const cities = useMemo(() => {
    const set = new Set(publishedEvents.map((e) => e.city).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [publishedEvents]);

  const filteredEvents = useMemo(() => {
    return publishedEvents.filter((ev) => {
      const term = search.trim().toLowerCase();
      if (
        term &&
        !ev.title.toLowerCase().includes(term) &&
        !ev.description.toLowerCase().includes(term) &&
        !ev.city.toLowerCase().includes(term) &&
        !ev.venue.toLowerCase().includes(term)
      ) {
        return false;
      }
      if (city !== 'All' && ev.city !== city) return false;
      if (mode !== 'All' && ev.mode !== mode) return false;
      if (priceFilter === 'Free' && ev.price > 0) return false;
      if (priceFilter === 'Paid' && ev.price === 0) return false;
      if (categoryId !== 'All' && ev.categoryId !== Number(categoryId)) return false;
      return true;
    });
  }, [publishedEvents, search, city, mode, priceFilter, categoryId]);

  const spotlightEvent =
    filteredEvents.find((e) => e.isFeatured) || filteredEvents[0] || null;
  const gridEvents = spotlightEvent
    ? filteredEvents.filter((e) => e.id !== spotlightEvent.id)
    : filteredEvents;

  return (
    <main className="container">
      <section className="hero-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="hero-title">Upcoming Events</h1>
            <p className="hero-subtitle">
              Discover the latest tech conferences, workshops, hackathons, and training programs hosted by XYZ Events Pvt. Ltd.
            </p>
          </div>
          <span style={{ fontSize: '0.84rem', color: '#64748b', fontWeight: 600 }}>
            Showing {filteredEvents.length} event{filteredEvents.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Filter Bar matching Screenshot 1 */}
        <div className="filter-bar">
          <div className="input-wrap">
            <Search size={16} color="#64748b" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events, topics, venues..."
            />
          </div>

          <div className="input-wrap">
            <MapPin size={15} color="#64748b" />
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cities' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="input-wrap">
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="All">All Modes</option>
              <option value="InPerson">In-Person</option>
              <option value="Virtual">Virtual</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>

          <div className="input-wrap">
            <select value={priceFilter} onChange={(e) => setPriceFilter(e.target.value)}>
              <option value="All">Any Price</option>
              <option value="Free">Free</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`icon-btn ${viewType === 'grid' ? 'btn-dark' : ''}`}
              style={viewType === 'grid' ? { background: '#0f172a', color: '#fff' } : {}}
              onClick={() => setViewType('grid')}
              title="Grid View"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              style={viewType === 'list' ? { background: '#0f172a', color: '#fff' } : {}}
              onClick={() => setViewType('list')}
              title="List View"
            >
              <List size={16} />
            </button>
          </div>
        </div>

        <div className="category-pills">
          <button
            className={`pill-btn ${categoryId === 'All' ? 'active' : ''}`}
            onClick={() => setCategoryId('All')}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`pill-btn ${Number(categoryId) === cat.id ? 'active' : ''}`}
              onClick={() => setCategoryId(String(cat.id))}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* Spotlight Section */}
      {spotlightEvent && (
        <section>
          <div className="section-heading">
            <h2>Spotlight</h2>
          </div>

          <div className="spotlight-card">
            <div className="spotlight-visual">
              <span className="spotlight-badge">Featured Event</span>

              <div className="spotlight-visual-meta">
                <div style={{ fontSize: '0.84rem', opacity: 0.78, marginBottom: 6 }}>
                  {spotlightEvent.categoryName} • {spotlightEvent.mode}
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.2 }}>
                  {spotlightEvent.title}
                </div>
                <div style={{ marginTop: 14, display: 'flex', gap: 16, fontSize: '0.84rem', opacity: 0.85 }}>
                  <span>
                    <Users size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    {spotlightEvent.availableSeats} seats left
                  </span>
                  <span>{spotlightEvent.price === 0 ? 'Free Entry' : `₹${spotlightEvent.price}`}</span>
                </div>
              </div>
            </div>

            <div className="spotlight-body">
              <div className="spotlight-meta">
                <span>
                  <Calendar size={15} />
                  {new Date(spotlightEvent.startDateTime).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </span>
                <span>
                  <MapPin size={15} />
                  {spotlightEvent.city} • {spotlightEvent.venue}
                </span>
              </div>

              <h3 className="spotlight-title">{spotlightEvent.title}</h3>
              <p className="spotlight-desc">{spotlightEvent.description}</p>

              <div className="tag-row">
                <span className="tag">{spotlightEvent.categoryName}</span>
                <span className="tag">{spotlightEvent.mode}</span>
                <span className="tag">
                  {spotlightEvent.price === 0 ? 'Free' : `Paid • ₹${spotlightEvent.price}`}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                <button
                  className="btn btn-dark"
                  onClick={() => onQuickBook(spotlightEvent)}
                >
                  {spotlightEvent.availableSeats > 0 ? 'Register Now' : 'Join Waitlist'}
                  <ArrowRight size={16} />
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => onSelectEvent(spotlightEvent)}
                >
                  View Details
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Remaining Upcoming Events */}
      <section>
        <div className="section-heading">
          <h2>All Upcoming Events</h2>
        </div>

        {gridEvents.length === 0 && !spotlightEvent ? (
          <div className="panel" style={{ textAlign: 'center', padding: 48, marginBottom: 48 }}>
            <Sparkles size={28} color="#5b4fe9" />
            <h3 style={{ marginBottom: 6 }}>No events match your filters</h3>
            <p style={{ color: '#64748b', marginTop: 0 }}>
              Try clearing your search or selecting All Categories.
            </p>
          </div>
        ) : (
          <div className={viewType === 'grid' ? 'events-grid' : 'events-list'}>
            {gridEvents.map((ev) => {
              const fillPct = ev.capacity > 0 ? Math.min(100, Math.round((ev.confirmedCount / ev.capacity) * 100)) : 0;
              return (
                <article
                  key={ev.id}
                  className="event-card"
                  style={viewType === 'list' ? { flexDirection: 'row', alignItems: 'center' } : {}}
                >
                  <div
                    className="event-card-banner"
                    style={{
                      background: `linear-gradient(135deg, ${ev.themeColor || '#5B4FE9'}, #0f172a)`,
                      ...(viewType === 'list' ? { width: 230, height: '100%', minHeight: 145, flexShrink: 0 } : {})
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="spotlight-badge">{ev.categoryName}</span>
                      <span className="spotlight-badge">
                        {ev.price === 0 ? 'Free' : `₹${ev.price}`}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', opacity: 0.9 }}>
                      {new Date(ev.startDateTime).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}{' '}
                      • {ev.mode}
                    </div>
                  </div>

                  <div className="event-card-body">
                    <h3 className="event-card-title">{ev.title}</h3>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={13} /> {ev.venue}, {ev.city}
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '0.85rem',
                        color: '#475569',
                        lineHeight: 1.5,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                    >
                      {ev.description}
                    </p>

                    <div className="seat-bar-wrap">
                      <div className="seat-bar-label">
                        <span>
                          {ev.availableSeats > 0
                            ? `${ev.availableSeats} seats left`
                            : `Full (${ev.waitlistedCount} waitlisted)`}
                        </span>
                        <span>
                          {ev.confirmedCount}/{ev.capacity}
                        </span>
                      </div>
                      <div className="seat-bar-track">
                        <div className="seat-bar-fill" style={{ width: `${fillPct}%`, background: ev.themeColor || '#5B4FE9' }} />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                      <button
                        className="btn btn-dark btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => onQuickBook(ev)}
                      >
                        {ev.availableSeats > 0 ? 'Book Event' : 'Join Waitlist'}
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => onSelectEvent(ev)}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
