import { describe, expect, it } from "vitest";
import { formatUpdatedAt } from "./formatUpdatedAt";

describe("formatUpdatedAt", () => {
  it("formats dates with a full month and consistent 12-hour time", () => {
    expect(formatUpdatedAt(new Date(2026, 11, 8, 10, 34, 59)))
      .toBe("December 8, 2026 10:34AM");
  });

  it("returns a placeholder for missing or invalid dates", () => {
    expect(formatUpdatedAt(null)).toBe("—");
    expect(formatUpdatedAt("not-a-date")).toBe("—");
  });
});
