import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api";
import { Badge, PageHeader } from "../components/Ui";
import type { EventItem } from "../types";

export function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"success" | "error">("success");

  async function load() {
    const data = await api<{ event: EventItem }>(`/events/${id}`);
    setEvent(data.event);
  }

  useEffect(() => {
    load();
  }, [id]);

  async function register() {
    try {
      await api(`/events/${id}/register`, { method: "POST" });
      setMessage("Registration updated. Check notifications for confirmation.");
      setMessageTone("success");
      load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to register for this event.");
      setMessageTone("error");
    }
  }

  async function bookmark() {
    await api(`/events/${id}/bookmark`, { method: "POST" });
    load();
  }

  if (!event) return <div className="page"><div className="card">Loading event...</div></div>;

  return (
    <div className="page">
      <PageHeader
        eyebrow={event.category}
        title={event.title}
        description={event.description}
        actions={
          <>
            <button className="secondary-button" onClick={bookmark}>{event.isBookmarked ? "Saved" : "Save event"}</button>
            <button className="primary-button" onClick={register}>{event.isRegistered ? "Registered" : "Register"}</button>
          </>
        }
      />

      {message && <div className={messageTone === "success" ? "success-box" : "error-box"}>{message}</div>}

      <section className="detail-grid">
        <article className="card span-2">
          <h2>Why this matters</h2>
          <p>
            This event supports campus and career growth by connecting your interests, branch, and placement preparation
            with a concrete activity you can attend and track.
          </p>
          <div className="tag-row">{event.tags.map((tag) => <Badge key={tag}>{tag}</Badge>)}</div>
        </article>

        <article className="card">
          <h2>Event details</h2>
          <div className="facts">
            <span><strong>Date</strong>{new Date(event.startsAt).toLocaleString()}</span>
            <span><strong>Venue</strong>{event.venue}</span>
            <span><strong>Organizer</strong>{event.club}</span>
            <span><strong>Seats</strong>{event.registeredCount}/{event.seats} registered</span>
          </div>
        </article>

        <article className="card">
          <h2>Eligibility</h2>
          <p>{event.branchEligibility.length ? event.branchEligibility.join(", ") : "Open to all branches"}</p>
        </article>
      </section>
    </div>
  );
}
