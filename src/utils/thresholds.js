export const THRESHOLDS = {
  temp: { normalMin: 25, normalMax: 30, moderateMin: 23, moderateMax: 32, warningMargin: 1 },
  ph: { normalMin: 6.5, normalMax: 8.5, moderateMin: 6, moderateMax: 9, warningMargin: 0.1 },
  do: { normalMin: 5, normalMax: 12, moderateMin: 3, moderateMax: 14, warningMargin: 1 },
  sal: { normalMin: 10, normalMax: 25, moderateMin: 5, moderateMax: 30, warningMargin: 1 },
};

export function getParamStatus(param, value) {
  const threshold = THRESHOLDS[param];
  if (!threshold) return "normal";
  if (value == null || Number.isNaN(Number(value))) return "offline";

  if (value >= threshold.normalMin && value <= threshold.normalMax) {
    if (value <= threshold.normalMin + threshold.warningMargin
      || value >= threshold.normalMax - threshold.warningMargin) return "moderate";
    return "normal";
  }
  if (value >= threshold.moderateMin && value <= threshold.moderateMax) return "moderate";
  return "critical";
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
