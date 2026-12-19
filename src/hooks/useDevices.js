import { useMemo } from "react";
import { useCollection } from "./useCollection";

export function getDeviceConnectivityLabel(connectivityStatus) {
  const status = String(connectivityStatus || "").toLowerCase();
  if (status === "offline") return "Offline";
  if (status === "online" || status === "weak") return "Online";
  return "Unknown";
}

export function useDevices() {
  const { items, loading, error, refresh } = useCollection("devices");

  const devices = useMemo(() => items.map((item) => ({
    id: String(item.id).replace(/^device_/, ""),
    name: item.deviceName,
    status: item.status,
    deviceKey: item.deviceKey ?? null,
    connectivityStatus: item.connectivityStatus ?? "unknown",
    batteryPercentage: item.batteryPercentage ?? null,
    signalStrength: item.signalStrength ?? null,
    activeSensorsCount: item.activeSensorsCount ?? 0,
    lastSeenAt: item.lastSeenAt ?? null,
    farm: item.farmId,
    pond: item.pondId,
    registered: item.installedAt
      ? new Date(item.installedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : null,
    farmId: item.farmId,
    pondId: item.pondId,
  })), [items]);

  return { devices, loading, error, refresh };
}
