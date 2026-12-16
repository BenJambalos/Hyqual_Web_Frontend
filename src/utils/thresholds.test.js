import { describe, expect, it } from "vitest";
import { getParamStatus, THRESHOLDS } from "./thresholds";

describe("water-quality thresholds", () => {
  it("uses the configured safe ranges", () => {
    expect(THRESHOLDS).toMatchObject({
      temp: { normalMin: 25, normalMax: 30 },
      ph: { normalMin: 6.5, normalMax: 8.5 },
      do: { normalMin: 5, normalMax: 12 },
      sal: { normalMin: 10, normalMax: 25 },
    });
  });

  it.each([
    ["temp", 29.5],
    ["temp", 25.5],
    ["ph", 8.4],
    ["ph", 6.6],
    ["do", 5.5],
    ["do", 11.5],
    ["sal", 10.5],
    ["sal", 24.5],
  ])("marks %s at %s near a safe-range edge as moderate", (param, value) => {
    expect(getParamStatus(param, value)).toBe("moderate");
  });

  it.each([
    ["temp", 27],
    ["ph", 7.5],
    ["do", 8],
    ["sal", 18],
  ])("keeps %s at %s in the middle of its safe range normal", (param, value) => {
    expect(getParamStatus(param, value)).toBe("normal");
  });

  it.each([
    ["temp", 25],
    ["temp", 30],
    ["temp", 30.69],
    ["ph", 6.5],
    ["ph", 8.5],
    ["do", 5],
    ["do", 12],
    ["sal", 10],
    ["sal", 25],
  ])("marks %s at %s on or beyond a safe-range limit critical", (param, value) => {
    expect(getParamStatus(param, value)).toBe("critical");
  });
});
