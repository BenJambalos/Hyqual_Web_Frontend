import { describe, expect, it } from "vitest";
import { buildReadingData } from "./useLiveReading";

describe("buildReadingData", () => {
  it("uses the newest timestamp across sensor parameters", () => {
    const result = buildReadingData({
      temperature: [{ value: 25, createdAt: "2026-12-04T10:00:00.000Z" }],
      ph: [{ value: 7, createdAt: "2026-12-04T10:02:00.000Z" }],
      do: [{ value: 6, createdAt: "2026-12-04T09:59:00.000Z" }],
      ec: [],
    });

    expect(result.reading.lastUpdated).toBe("2026-12-04T10:02:00.000Z");
  });
});
