// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import FarmLocationMap from "./FarmLocationMap";
import { api } from "../api/client";
import { useFarms } from "../hooks/useFarms";

const { mapMock } = vi.hoisted(() => ({
  mapMock: { panTo: vi.fn(), setZoom: vi.fn() },
}));

vi.mock("@react-google-maps/api", () => ({
  GoogleMap: ({ children, onClick, onLoad }) => {
    onLoad?.(mapMock);
    return (
      <div
        data-testid="google-map"
        onClick={() => onClick?.({ latLng: { lat: () => 13.5, lng: () => 121.2 } })}
      >
        {children}
      </div>
    );
  },
  Marker: () => <span data-testid="map-marker" />,
  useJsApiLoader: () => ({ isLoaded: true }),
}));

vi.mock("../api/client", () => ({
  api: {
    updateRecord: vi.fn(),
  },
}));

vi.mock("../components/Sidebar", () => ({
  default: () => <aside>Sidebar</aside>,
}));

vi.mock("../hooks/useFarms", () => ({
  useFarms: vi.fn(),
}));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("hyqual_user", JSON.stringify({ role: "BFAR Admin" }));
  window.google = { maps: { SymbolPath: { CIRCLE: "circle" } } };
  mapMock.panTo.mockClear();
  mapMock.setZoom.mockClear();
  useFarms.mockReturnValue({
    farms: [{
      id: "farm-1",
      name: "Calapan Shrimp Farm",
      owner: "Juan Cruz",
      location: "Calapan City",
      lat: null,
      lng: null,
      ponds: [{ id: "pond-1", registeredDevice: false, deviceOnline: false }],
    }],
    loading: false,
    error: null,
  });
  api.updateRecord.mockResolvedValue({ id: "farm-1" });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("FarmLocationMap location selection", () => {
  it("lets a BFAR Admin place and save a farm location from the map", async () => {
    render(
      <MemoryRouter>
        <FarmLocationMap />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Calapan Shrimp Farm"));
    expect(screen.getByText("Location not set")).toBeInTheDocument();
    expect(mapMock.panTo).toHaveBeenCalledWith({ lat: 13.4117, lng: 121.1803 });
    expect(mapMock.setZoom).toHaveBeenCalledWith(10);
    fireEvent.click(screen.getByRole("button", { name: /set location on map/i }));

    expect(screen.getAllByText(/click the map to set calapan shrimp farm's location/i)).toHaveLength(2);
    expect(screen.getByRole("button", { name: /save location/i })).toBeDisabled();
    expect(document.querySelector(".farm-location-selection-backdrop")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("google-map"));

    expect(screen.getByText("13.500000, 121.200000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /save location/i }));

    await waitFor(() => {
      expect(api.updateRecord).toHaveBeenCalledWith("farms", "farm-1", {
        latitude: 13.5,
        longitude: 121.2,
      });
    });
    expect(document.querySelector(".farm-location-selection-backdrop")).not.toBeInTheDocument();
  });

  it("saves coordinates by farm ID when multiple farms share an address", async () => {
    useFarms.mockReturnValue({
      farms: [
        {
          id: "display-key-a",
          farmId: 41,
          name: "First Farm",
          owner: "Juan Cruz",
          location: "Same address",
          lat: null,
          lng: null,
          ponds: [{ id: "pond-1", registeredDevice: false, deviceOnline: false }],
        },
        {
          id: "display-key-b",
          farmId: 42,
          name: "Second Farm",
          owner: "Maria Santos",
          location: "Same address",
          lat: null,
          lng: null,
          ponds: [{ id: "pond-2", registeredDevice: false, deviceOnline: false }],
        },
      ],
      loading: false,
      error: null,
    });

    render(
      <MemoryRouter>
        <FarmLocationMap />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Second Farm"));
    fireEvent.click(screen.getByRole("button", { name: /set location on map/i }));
    fireEvent.click(screen.getByTestId("google-map"));
    fireEvent.click(screen.getByRole("button", { name: /save location/i }));

    await waitFor(() => {
      expect(api.updateRecord).toHaveBeenCalledWith("farms", "42", {
        latitude: 13.5,
        longitude: 121.2,
      });
    });
    expect(api.updateRecord).toHaveBeenCalledTimes(1);
  });
});
