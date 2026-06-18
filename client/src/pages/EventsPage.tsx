import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Badge, EmptyState, PageHeader } from "../components/Ui";
import type { EventItem } from "../types";

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    api<{ items: EventItem[] }>(`/events?${params}`).then((data) => setEvents(data.items));
  }, [search, category]);

  return (
    <div className="page">
      <PageHeader
        eyebrow="Campus events"
        title="Find opportunities worth your time"
        description="Filter workshops, hackathons, career sessions, and club events by relevance to your profile and goals."
      />

      <div className="filters">
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events, clubs, skills..." />
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">All categories</option>
          <option>Workshop</option>
          <option>Hackathon</option>
          <option>Career</option>
        </select>
      </div>

      <section className="cards-grid">
        {events.map((event) => (
          <Link className="opportunity-card" to={`/events/${event.id}`} key={event.id}>
            <div className="card-topline">
              <Badge tone="brand">{event.category}</Badge>
              <span>{event.seatsLeft} seats left</span>
            </div>
            <h2>{event.title}</h2>
            <p>{event.description}</p>
            <div className="meta-row">
              <span>{new Date(event.startsAt).toLocaleDateString()}</span>
              <span>{event.venue}</span>
            </div>
            <div className="tag-row">
              {event.tags.slice(0, 4).map((tag) => <Badge key={tag}>{tag}</Badge>)}
            </div>
          </Link>
        ))}
      </section>
      {!events.length && <EmptyState title="No events found" body="Try a different search or check back after new club announcements." />}
    </div>
  );
}
