import { describe, expect, it } from "vitest";
import {
  buildAnalytics,
  getDefaultHistoryDateRange,
  filterHistoryByDateRange,
  formatDateRange,
  getHistoryDateRange,
} from "./reportAnalytics";

describe("reports and analytics status summaries", () => {
  it("tracks the selected parameter status through the trend and distribution", () => {
    const result = buildAnalytics([
      { createdAt: "2026-11-04T08:00:00", ph: 7.5 },
      { createdAt: "2026-11-04T09:00:00", ph: 8.4 },
      { createdAt: "2026-11-04T10:00:00", ph: 8.5 },
      { createdAt: "2026-11-03T10:00:00" },
    ], ["phLevel"]);

    expect(result.distribution.find((status) => status.label === "Offline")).toMatchObject({
      key: "offline",
      color: "#6b7280",
      percent: 25,
    });
    expect(result.trend).toEqual([
      { month: "Nov 3", normal: 0, critical: 0, moderate: 0, offline: 1 },
      { month: "Nov 4", normal: 1, critical: 1, moderate: 1, offline: 0 },
    ]);
  });

  it("uses only selected parameters and treats an empty selection as all parameters", () => {
    const history = [{
      createdAt: "2026-11-04T08:00:00",
      ph: 8.4,
      sal: 12,
      temp: 30,
    }];
    const selected = buildAnalytics(history, ["phLevel", "salinity"]);
    expect(selected.distribution.map(({ label, percent }) => ({ label, percent }))).toEqual([
      { label: "Normal", percent: 50 },
      { label: "Critical", percent: 0 },
      { label: "Moderate", percent: 50 },
      { label: "Offline", percent: 0 },
    ]);

    const all = buildAnalytics(history, []);
    expect(all.distribution.map(({ label, percent }) => ({ label, percent }))).toEqual([
      { label: "Normal", percent: 25 },
      { label: "Critical", percent: 25 },
      { label: "Moderate", percent: 25 },
      { label: "Offline", percent: 25 },
    ]);
  });

  it("filters trend readings inclusively by the selected local dates", () => {
    const history = [
      { createdAt: "2026-11-04T23:59:59", status: "normal" },
      { createdAt: "2026-11-05T00:00:00", status: "critical" },
      { createdAt: "2026-11-02T00:00:00", status: "offline" },
    ];

    expect(filterHistoryByDateRange(history, { from: "2026-11-02", to: "2026-11-04" }))
      .toEqual([history[0], history[2]]);
  });

  it("calculates status distribution from readings within the selected date range", () => {
    const history = [
      { createdAt: "2026-11-01T12:00:00", ph: 8.5 },
      { createdAt: "2026-11-03T12:00:00", ph: 7.5 },
      { createdAt: "2026-11-04T12:00:00", ph: 8.4 },
      { createdAt: "2026-11-06T12:00:00" },
    ];
    const rangedHistory = filterHistoryByDateRange(history, {
      from: "2026-11-03",
      to: "2026-11-04",
    });
    const { distribution } = buildAnalytics(rangedHistory, ["phLevel"]);

    expect(distribution.map(({ label, percent }) => ({ label, percent }))).toEqual([
      { label: "Normal", percent: 50 },
      { label: "Critical", percent: 0 },
      { label: "Moderate", percent: 50 },
      { label: "Offline", percent: 0 },
    ]);
  });

  it("formats and derives the displayed date range", () => {
    expect(formatDateRange("2026-11-02", "2026-11-04")).toBe("November 2 - 4, 2026");
    expect(formatDateRange("2026-11-30", "2026-12-02")).toBe("November 30 - December 2, 2026");
    expect(getHistoryDateRange([
      { createdAt: "2026-11-04T08:00:00" },
      { createdAt: "2026-11-02T08:00:00" },
    ])).toEqual({ from: "2026-11-02", to: "2026-11-04" });
  });

  it("defaults the trend to one month ending on the newest reading", () => {
    expect(getDefaultHistoryDateRange([
      { createdAt: "2026-11-16T08:00:00" },
      { createdAt: "2026-08-02T08:00:00" },
      { createdAt: "2026-10-16T08:00:00" },
    ])).toEqual({ from: "2026-10-16", to: "2026-11-16" });
  });

  it("clamps the default start date when the previous month is shorter", () => {
    expect(getDefaultHistoryDateRange([
      { createdAt: "2026-03-31T08:00:00" },
    ])).toEqual({ from: "2026-02-28", to: "2026-03-31" });
  });
});
