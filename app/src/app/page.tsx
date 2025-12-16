"use client";

import { useEffect, useMemo, useState } from "react";

type Shift = "Morning" | "Evening" | "Night";

type RoomStatus =
  | "Occupied"
  | "Vacant Clean"
  | "Vacant Dirty"
  | "Do Not Disturb"
  | "Sleep Out";

type ServiceTag = "Baby Cot" | "Extra Bed" | "Late Checkout" | "VIP Setup";

type RoomRecord = {
  number: string;
  status: RoomStatus;
  occupants: number;
  notes?: string;
  tags: ServiceTag[];
};

type FormState = {
  date: string;
  shift: Shift;
  attendant: string;
  rooms: RoomRecord[];
};

const STORAGE_KEY = "discrepancy-form";

const statusOptions: { value: RoomStatus; label: string }[] = [
  { value: "Occupied", label: "Occupied" },
  { value: "Vacant Clean", label: "Vacant Clean" },
  { value: "Vacant Dirty", label: "Vacant Dirty" },
  { value: "Do Not Disturb", label: "Do Not Disturb" },
  { value: "Sleep Out", label: "Sleep Out" },
];

const serviceTags: ServiceTag[] = [
  "Baby Cot",
  "Extra Bed",
  "Late Checkout",
  "VIP Setup",
];

const seedRooms: RoomRecord[] = [
  { number: "101", status: "Occupied", occupants: 2, tags: [] },
  { number: "102", status: "Vacant Clean", occupants: 0, tags: [] },
  { number: "103", status: "Occupied", occupants: 2, tags: [] },
  { number: "104", status: "Occupied", occupants: 4, tags: [] },
  { number: "105", status: "Vacant Clean", occupants: 0, tags: [] },
  { number: "106", status: "Occupied", occupants: 4, tags: [] },
  { number: "107", status: "Occupied", occupants: 2, tags: [] },
  { number: "108", status: "Do Not Disturb", occupants: 0, tags: [] },
  { number: "109", status: "Occupied", occupants: 2, tags: [] },
  { number: "201", status: "Sleep Out", occupants: 0, tags: [] },
  { number: "202", status: "Occupied", occupants: 2, tags: [] },
  { number: "203", status: "Vacant Dirty", occupants: 0, tags: [] },
  { number: "204", status: "Occupied", occupants: 4, tags: [] },
  { number: "205", status: "Occupied", occupants: 1, tags: [] },
  { number: "206", status: "Occupied", occupants: 2, tags: [] },
  { number: "207", status: "Occupied", occupants: 2, tags: [] },
  { number: "208", status: "Occupied", occupants: 2, tags: [] },
  { number: "209", status: "Occupied", occupants: 2, tags: [] },
  { number: "301", status: "Occupied", occupants: 3, tags: ["Baby Cot"] },
  { number: "302", status: "Occupied", occupants: 1, tags: [] },
  { number: "303", status: "Occupied", occupants: 1, tags: [] },
  { number: "304", status: "Occupied", occupants: 4, tags: ["Extra Bed"] },
  { number: "305", status: "Occupied", occupants: 2, tags: [] },
  { number: "306", status: "Occupied", occupants: 2, tags: [] },
  { number: "307", status: "Do Not Disturb", occupants: 0, tags: [] },
  { number: "308", status: "Occupied", occupants: 2, tags: [] },
  { number: "309", status: "Occupied", occupants: 2, tags: [] },
];

const createDefaultState = (): FormState => ({
  date: "2025-12-14",
  shift: "Morning",
  attendant: "Sai",
  rooms: seedRooms.map((room) => ({ ...room, tags: [...room.tags] })),
});

export default function Home() {
  const [form, setForm] = useState<FormState>(() => {
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as FormState;
          if (Array.isArray(parsed.rooms)) {
            return {
              ...parsed,
              rooms: parsed.rooms.map((room) => ({
                ...room,
                tags: [...room.tags],
              })),
            };
          }
        } catch {
          // noop
        }
      }
    }
    return createDefaultState();
  });
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState<"idle" | "success" | "unavailable">(
    "idle",
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  const summary = useMemo(() => {
    const statusCount: Record<RoomStatus, number> = {
      Occupied: 0,
      "Vacant Clean": 0,
      "Vacant Dirty": 0,
      "Do Not Disturb": 0,
      "Sleep Out": 0,
    };
    let totalGuests = 0;
    let roomsNeedingAttention = 0;

    form.rooms.forEach((room) => {
      statusCount[room.status] += 1;
      if (room.status === "Occupied") {
        totalGuests += room.occupants;
      }
      if (room.tags.length > 0 || room.notes) {
        roomsNeedingAttention += 1;
      }
    });

    return { statusCount, totalGuests, roomsNeedingAttention };
  }, [form.rooms]);

  const whatsappText = useMemo(() => {
    const header = `Occupancy - ${form.shift}\nDate: ${form.date}\nAttendant: ${form.attendant}\n`;
    const roomLines = form.rooms
      .map((room) => {
        const statusLabel =
          room.status === "Occupied"
            ? `occ ${room.occupants}`
            : room.status === "Vacant Clean"
              ? "VC"
              : room.status === "Vacant Dirty"
                ? "VD"
                : room.status === "Do Not Disturb"
                  ? "DND"
                  : "S/O";
        const tags =
          room.tags.length > 0 ? ` (${room.tags.join(", ")})` : "";
        const notes = room.notes ? ` - ${room.notes}` : "";
        return `${room.number} - ${statusLabel}${tags}${notes}`;
      })
      .join("\n");

    const services = form.rooms
      .filter((room) => room.tags.length > 0)
      .map((room) => `${room.number}: ${room.tags.join(", ")}`)
      .join("\n");

    const servicesBlock = services
      ? `\n\nRequests:\n${services}`
      : "";

    return `${header}\n${roomLines}${servicesBlock}`;
  }, [form]);

  const whatsappUrl = useMemo(() => {
    return `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
  }, [whatsappText]);

  const updateForm = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const updateRoom = (roomNumber: string, updates: Partial<RoomRecord>) => {
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.map((room) =>
        room.number === roomNumber ? { ...room, ...updates } : room,
      ),
    }));
  };

  const toggleTag = (roomNumber: string, tag: ServiceTag) => {
    setForm((prev) => ({
      ...prev,
      rooms: prev.rooms.map((room) => {
        if (room.number !== roomNumber) return room;
        const hasTag = room.tags.includes(tag);
        return {
          ...room,
          tags: hasTag
            ? room.tags.filter((value) => value !== tag)
            : [...room.tags, tag],
        };
      }),
    }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    if (!navigator.share) {
      setShared("unavailable");
      return;
    }
    try {
      await navigator.share({
        text: whatsappText,
        title: "Housekeeping Discrepancy",
      });
      setShared("success");
      setTimeout(() => setShared("idle"), 3000);
    } catch {
      setShared("idle");
    }
  };

  const resetForm = () => {
    setForm(createDefaultState());
    setCopied(false);
    setShared("idle");
  };

  return (
    <main className="page-shell">
      <header className="page-header">
        <div className="header-top">
          <div>
            <h1>Housekeeping Discrepancy</h1>
            <p className="muted">
              Capture the room status quickly and share to WhatsApp.
            </p>
          </div>
          <button type="button" onClick={resetForm} className="ghost-btn">
            Reset to Default
          </button>
        </div>
        <div className="meta-grid">
          <label className="field">
            <span>Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(event) => updateForm("date", event.target.value)}
            />
          </label>
          <label className="field">
            <span>Shift</span>
            <select
              value={form.shift}
              onChange={(event) => updateForm("shift", event.target.value as Shift)}
            >
              <option value="Morning">Morning</option>
              <option value="Evening">Evening</option>
              <option value="Night">Night</option>
            </select>
          </label>
          <label className="field">
            <span>Attendant</span>
            <input
              type="text"
              value={form.attendant}
              onChange={(event) => updateForm("attendant", event.target.value)}
              placeholder="Name"
            />
          </label>
        </div>
        <div className="summary">
          <div>
            <span className="summary-title">Occupied</span>
            <span className="summary-value">
              {summary.statusCount["Occupied"]}
            </span>
          </div>
          <div>
            <span className="summary-title">Vacant Clean</span>
            <span className="summary-value">
              {summary.statusCount["Vacant Clean"]}
            </span>
          </div>
          <div>
            <span className="summary-title">Vacant Dirty</span>
            <span className="summary-value">
              {summary.statusCount["Vacant Dirty"]}
            </span>
          </div>
          <div>
            <span className="summary-title">DND / S/O</span>
            <span className="summary-value">
              {summary.statusCount["Do Not Disturb"] +
                summary.statusCount["Sleep Out"]}
            </span>
          </div>
          <div>
            <span className="summary-title">Total Guests</span>
            <span className="summary-value">{summary.totalGuests}</span>
          </div>
          <div>
            <span className="summary-title">Follow Ups</span>
            <span className="summary-value">
              {summary.roomsNeedingAttention}
            </span>
          </div>
        </div>
      </header>

      <section className="actions">
        <button type="button" onClick={handleCopy} className="primary-btn">
          {copied ? "Copied!" : "Copy WhatsApp Summary"}
        </button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="secondary-btn"
        >
          Open in WhatsApp
        </a>
        <button type="button" onClick={handleShare} className="ghost-btn">
          {shared === "success"
            ? "Shared!"
            : shared === "unavailable"
              ? "Share not supported"
              : "Share via Device"}
        </button>
      </section>

      <section className="rooms">
        {form.rooms.map((room) => (
          <article key={room.number} className="room-card">
            <header className="room-card__header">
              <h2>Room {room.number}</h2>
              <select
                value={room.status}
                onChange={(event) => {
                  const newStatus = event.target.value as RoomStatus;
                  updateRoom(room.number, {
                    status: newStatus,
                    occupants:
                      newStatus === "Occupied" ? Math.max(1, room.occupants) : 0,
                  });
                }}
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </header>
            {room.status === "Occupied" && (
              <label className="field">
                <span>Guests</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={room.occupants}
                  onChange={(event) =>
                    updateRoom(room.number, {
                      occupants: Number(event.target.value),
                    })
                  }
                />
              </label>
            )}
            <div className="tag-row">
              {serviceTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={
                    room.tags.includes(tag)
                      ? "tag-button tag-button--active"
                      : "tag-button"
                  }
                  onClick={() => toggleTag(room.number, tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
            <label className="field">
              <span>Notes</span>
              <textarea
                rows={2}
                placeholder="Housekeeping notes, minibar, etc."
                value={room.notes ?? ""}
                onChange={(event) =>
                  updateRoom(room.number, { notes: event.target.value })
                }
              />
            </label>
          </article>
        ))}
      </section>

      <section className="preview">
        <h2>WhatsApp Preview</h2>
        <pre>{whatsappText}</pre>
      </section>
    </main>
  );
}
