// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import DeviceRegistry from "./DeviceRegistry";

const { createRecord, deleteRecord, refresh } = vi.hoisted(() => ({
  createRecord: vi.fn(),
  deleteRecord: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("../../components/SuperadminSidebar", () => ({ default: () => null }));
vi.mock("../../hooks/useDeviceStatus", () => ({ useDeviceStatus: () => ({ assignment: null }) }));
vi.mock("../../hooks/useDevices", () => ({
  getDeviceConnectivityLabel: (status) => status === "online" ? "Online" : "Offline",
  useDevices: () => ({
    devices: [{
      id: "12",
      name: "Pond 1 sensor",
      status: "active",
      deviceKey: "dk_658a8888f7d16354a56cbe4401b58396",
      connectivityStatus: "online",
      farmId: "3",
      pondId: "7",
      registered: "Dec 19, 2026",
    }],
    loading: false,
    error: null,
    refresh,
  }),
}));
vi.mock("../../hooks/useFarms", () => ({
  useFarms: () => ({
    farms: [{ id: "3", name: "Bluewater Farm", ponds: [{ id: "7", name: "Pond 1" }] }],
    loading: false,
    error: null,
  }),
}));
vi.mock("../../api/client", () => ({
  api: {
    createRecord,
    deleteRecord,
  },
}));

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  createRecord.mockResolvedValue({ id: "13" });
  deleteRecord.mockResolvedValue(undefined);
});

describe("DeviceRegistry", () => {
  it("shows device IDs and keys", () => {
    render(<DeviceRegistry />);

    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("dk_658a8888f7d16354a56cbe4401b58396")).toBeInTheDocument();
  });

  it("creates a device with its farm and optional pond, then refreshes the registry", async () => {
    const user = userEvent.setup();
    render(<DeviceRegistry />);
    await user.click(screen.getByRole("button", { name: /add device/i }));

    const dialog = screen.getByRole("heading", { name: "Add device" }).parentElement;
    await user.type(within(dialog).getByPlaceholderText("e.g. Pond 1 sensor"), "New sensor");
    await user.selectOptions(within(dialog).getByLabelText("Farm"), "3");
    await user.selectOptions(within(dialog).getByLabelText("Pond (optional)"), "7");
    await user.click(within(dialog).getByRole("button", { name: "Add device" }));

    expect(createRecord).toHaveBeenCalledWith("devices", {
      deviceName: "New sensor",
      farmId: "3",
      pondId: "7",
    });
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("deactivates by device ID and refreshes instead of hard-deleting", async () => {
    const user = userEvent.setup();
    render(<DeviceRegistry />);
    await user.click(screen.getByRole("button", { name: "Deactivate device 12" }));
    await user.click(screen.getByRole("button", { name: "Deactivate" }));

    expect(deleteRecord).toHaveBeenCalledWith("devices", "12");
    expect(refresh).toHaveBeenCalledOnce();
  });
});
