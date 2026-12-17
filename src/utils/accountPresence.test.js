import { describe, expect, it } from "vitest";
import { formatLastSeen } from "./accountPresence";

describe("formatLastSeen", () => {
  const now = Date.parse("2026-11-22T12:00:00Z");

  it("shows Now while an account is online", () => {
    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - 30000).toISOString() },
      { "admin-1": { state: "online" } },
      now,
    )).toBe("Now");
  });

  it("shows elapsed time from the latest presence timestamp while offline", () => {
    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - 60 * 60000).toISOString() },
      { "admin-1": { state: "offline", lastChanged: now - 30 * 60000 } },
      now,
    )).toBe("30 min ago");
  });

  it("shows Never when no last-seen time is available", () => {
    expect(formatLastSeen({ id: "admin-1" }, {}, now)).toBe("Never");
  });

  it("uses relative day and week labels", () => {
    const day = 24 * 60 * 60 * 1000;

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - day).toISOString() },
      {},
      now,
    )).toBe("Yesterday");

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - 3 * day).toISOString() },
      {},
      now,
    )).toBe("3 days ago");

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - 14 * day).toISOString() },
      {},
      now,
    )).toBe("2 weeks ago");
  });

  it("shows singular and plural year-based labels", () => {
    const year = 365 * 24 * 60 * 60 * 1000;

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - year).toISOString() },
      {},
      now,
    )).toBe("1 year ago");

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - 4 * year).toISOString() },
      {},
      now,
    )).toBe("4 years ago");
  });

  it("shows singular and plural month-based labels", () => {
    const month = (365 * 24 * 60 * 60 * 1000) / 12;

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - month).toISOString() },
      {},
      now,
    )).toBe("1 month ago");

    expect(formatLastSeen(
      { id: "admin-1", lastSeen: new Date(now - 2 * month).toISOString() },
      {},
      now,
    )).toBe("2 months ago");
  });
});
