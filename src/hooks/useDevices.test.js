import { describe, expect, it } from "vitest";
import { getDeviceConnectivityLabel } from "./useDevices";

describe("getDeviceConnectivityLabel", () => {
  it("uses the database connectivity state rather than the device registration state", () => {
    expect(getDeviceConnectivityLabel("offline")).toBe("Offline");
    expect(getDeviceConnectivityLabel("online")).toBe("Online");
  });

  it("treats a weak connection as connected and missing status as unknown", () => {
    expect(getDeviceConnectivityLabel("weak")).toBe("Online");
    expect(getDeviceConnectivityLabel(null)).toBe("Unknown");
  });
});
