import { describe, expect, it } from "vitest";
import {
  getFarmMonitoringStatus,
  getPondMonitoringStatus,
} from "./monitoringStatus";

describe("monitoring status", () => {
  const criticalReadings = { temp: 36, ph: 5, do: 2, sal: 18 };

  it("reports ponds without a registered device as offline", () => {
    expect(getPondMonitoringStatus({
      registeredDevice: false,
      deviceOnline: false,
    }, criticalReadings)).toBe("offline");
  });

  it("reports registered devices without a recent connection as offline", () => {
    expect(getPondMonitoringStatus({
      registeredDevice: true,
      deviceOnline: false,
    }, criticalReadings)).toBe("offline");
  });

  it("uses water-quality readings only when the device is online", () => {
    expect(getPondMonitoringStatus({
      registeredDevice: true,
      deviceOnline: true,
    }, criticalReadings)).toBe("critical");
  });

  it("marks a farm offline only when all its ponds are offline", () => {
    expect(getFarmMonitoringStatus([
      { id: "1", registeredDevice: false, deviceOnline: false },
      { id: "2", registeredDevice: true, deviceOnline: false },
    ])).toBe("offline");
    expect(getFarmMonitoringStatus([
      { id: "1", registeredDevice: false, deviceOnline: false },
      {
        id: "2",
        registeredDevice: true,
        deviceOnline: true,
        temp: 28,
        ph: 8,
        do: 7,
        sal: 18,
      },
    ])).toBe("normal");
  });

});
