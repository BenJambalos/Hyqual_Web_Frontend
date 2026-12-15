import { getOverallStatus } from "./thresholds";

export function getPondMonitoringStatus(pond, readings = pond) {
  if (!pond.registeredDevice || !pond.deviceOnline) return "offline";
  return getOverallStatus(readings);
}

export function getFarmMonitoringStatus(ponds, readingsByPond = new Map()) {
  const statuses = ponds
    .map((pond) => getPondMonitoringStatus(pond, readingsByPond.get(String(pond.id)) ?? pond))
    .filter((status) => status !== "offline");

  if (statuses.length === 0) return "offline";
  if (statuses.includes("critical")) return "critical";
  if (statuses.includes("moderate")) return "moderate";
  return "normal";
}

