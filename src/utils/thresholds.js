export const THRESHOLDS = {
  temp: { normalMin: 25, normalMax: 30, warningMargin: 1 },
  ph: { normalMin: 6.5, normalMax: 8.5, warningMargin: 0.1 },
  do: { normalMin: 5, normalMax: 12, warningMargin: 1 },
  sal: { normalMin: 10, normalMax: 25, warningMargin: 1 },
};

export function getParamStatus(param, value) {
  const threshold = THRESHOLDS[param];
  if (!threshold) return "normal";
  if (value == null || Number.isNaN(Number(value))) return "offline";

  if (value <= threshold.normalMin || value >= threshold.normalMax) return "critical";
  if (value <= threshold.normalMin + threshold.warningMargin
    || value >= threshold.normalMax - threshold.warningMargin) return "moderate";
  return "normal";
}

export function getOverallStatus(readings) {
  const severity = { normal: 0, offline: 1, moderate: 2, critical: 3 };
  let worst = "normal";

  for (const param of ["temp", "ph", "do", "sal"]) {
    const status = getParamStatus(param, readings[param]);
    if (severity[status] > severity[worst]) worst = status;
  }

  return worst;
}
