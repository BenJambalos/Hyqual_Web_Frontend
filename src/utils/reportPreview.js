import { getParamStatus } from "./thresholds";
import { REPORT_INCIDENT_PARAMETER_COLUMNS, REPORT_PARAMETERS } from "./reportParameters";

export { REPORT_INCIDENT_PARAMETER_COLUMNS };

const REPORT_DEFINITIONS = {
  1: { title: "Weekly Summary Report", period: "week" },
  2: { title: "Weekly Summary Report", period: "week" },
  3: { title: "Daily Summary Report", period: "day" },
  4: { title: "Daily Summary Report", period: "day" },
  5: { title: "Monthly Summary Report", period: "month" },
  6: { title: "Yearly Summary Report", period: "year" },
};

export function getIncidentParameterValue(incident, parameterKey) {
  return incident.values?.[parameterKey] ?? "—";
}

function normalizeParameterKeys(selectedParameterKeys) {
  const selected = REPORT_PARAMETERS
    .filter((parameter) => selectedParameterKeys?.includes(parameter.key))
    .map((parameter) => parameter.key);
  return selected.length ? selected : REPORT_PARAMETERS.map((parameter) => parameter.key);
}

function average(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatValue(value, unit) {
  return unit ? `${value.toFixed(2)} ${unit}` : value.toFixed(2);
}

function formatRisk(status) {
  return status === "critical"
    ? "Critical - outside safe limits"
    : "Moderate - approaching safe limits";
}

function getIncidentValue(incident, parameter) {
  if (incident.values && Object.hasOwn(incident.values, parameter.key)) {
    return incident.values[parameter.key];
  }
  if (Object.hasOwn(incident, parameter.apiKey)) return incident[parameter.apiKey];
  if (Object.hasOwn(incident, parameter.key)) return incident[parameter.key];
  return incident.parameter === parameter.apiKey ? incident.value : null;
}

function liveRowsToReportRows(liveHistory) {
  return liveHistory
    .filter((row) => row.createdAt)
    .map((row) => ({
      recordedAt: row.createdAt,
      temperature: row.temp,
      phLevel: row.ph,
      dissolvedOxygen: row.do,
      salinity: row.sal,
    }));
}

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}${month}${day}`;
}

function formatReportDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatGeneratedDate(date) {
  const dateLabel = formatReportDate(date);
  const hour = date.getHours();
  const hour12 = hour % 12 || 12;
  const minute = String(date.getMinutes()).padStart(2, "0");
  const meridiem = hour < 12 ? "AM" : "PM";

  return `${dateLabel} ${hour12}:${minute}${meridiem}`;
}

function formatReportTimestamp(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return formatGeneratedDate(date);
}

function formatDateRange(start, end) {
    if (start.getFullYear() !== end.getFullYear()) {
      return `${formatReportDate(start)} - ${formatReportDate(end)}`;
    }
    if (start.getMonth() !== end.getMonth()) {
      const startLabel = new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
      }).format(start);
      return `${startLabel} - ${formatReportDate(end)}`;
    }
    const month = new Intl.DateTimeFormat("en-US", {
      month: "long",
    }).format(start);
    return `${month} ${start.getDate()} - ${end.getDate()}, ${start.getFullYear()}`;
}

export function getReportPeriod(reportId, now = new Date()) {
    const definition = REPORT_DEFINITIONS[reportId];
    if (!definition) return null;

    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (definition.period === "week") {
      const daysSinceMonday = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - daysSinceMonday);
    } else if (definition.period === "month") {
      start.setDate(1);
    } else if (definition.period === "year") {
      start.setMonth(0, 1);
    }
    const endExclusive = definition.period === "month"
      ? new Date(start.getFullYear(), start.getMonth() + 1, 1)
      : definition.period === "year"
        ? new Date(start.getFullYear() + 1, 0, 1)
        : new Date(start.getTime() + (definition.period === "week" ? 7 : 1) * 24 * 60 * 60 * 1000);
    const end = new Date(endExclusive);
    end.setDate(end.getDate() - 1);

    return {
      start,
      endExclusive,
      dateRange: definition.period === "week"
        ? formatDateRange(start, end)
        : definition.period === "month"
          ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(start)
          : definition.period === "year"
            ? String(start.getFullYear())
            : formatReportDate(start),
      generatedDate: formatGeneratedDate(now),
      reportId: `HQ-${dateKey(start)}${({ week: "W", day: "D", month: "M", year: "Y" })[definition.period]}`,
    };
}

function buildPondReport(pond, liveHistory = [], aggregatePond, aggregateData, selectedParameterKeys) {
  const pondHistory = liveHistory.filter((row) => String(row.pondId) === String(pond.id));
  const rows = liveRowsToReportRows(pondHistory);
  const selectedParameters = REPORT_PARAMETERS.filter((meta) => selectedParameterKeys.includes(meta.key));

  const parameters = selectedParameters.map((meta) => {
    const metric = aggregatePond?.[meta.apiKey];
    const values = rows.map((row) => row[meta.key]).filter((value) => value != null);
    const averageValue = aggregateData
      ? metric?.average
      : values.length ? average(values) : null;
    const minValue = aggregateData ? metric?.min : values.length ? Math.min(...values) : null;
    const maxValue = aggregateData ? metric?.max : values.length ? Math.max(...values) : null;
    const sampleCount = aggregateData ? metric?.count || 0 : values.length;
    if (averageValue == null) {
      return { parameter: meta.reportLabel, sampleCount, average: "—", min: "—", max: "—", status: "offline" };
    }

    return {
      parameter: meta.reportLabel,
      sampleCount,
      average: formatValue(averageValue, meta.unit),
      min: formatValue(minValue, meta.unit),
      max: formatValue(maxValue, meta.unit),
      status: getParamStatus(meta.thresholdKey, averageValue),
    };
  });

  const incidents = [];
  const reportIncidents = aggregateData
    ? (aggregateData.incidents || []).filter((incident) => (
      String(incident.pondId) === String(pond.id)
      && (!incident.parameter || selectedParameters.some((meta) => meta.apiKey === incident.parameter))
    ))
    : rows.filter((row) => selectedParameters.some((meta) => (
      row[meta.key] != null && getParamStatus(meta.thresholdKey, row[meta.key]) !== "normal"
    )));
  const incidentsByTimestamp = new Map();
  reportIncidents.forEach((incident) => {
    const recordedAt = incident.recordedAt;
    const timestamp = formatReportTimestamp(recordedAt);
    const timeKey = Number.isNaN(new Date(recordedAt).getTime())
      ? String(recordedAt)
      : String(new Date(recordedAt).getTime());
    const grouped = incidentsByTimestamp.get(timeKey) || {
      timestamp,
      values: Object.fromEntries(selectedParameters.map((meta) => [meta.key, "—"])),
      riskLevel: null,
    };

    selectedParameters.forEach((meta) => {
      const value = getIncidentValue(incident, meta);
      if (value == null || !Number.isFinite(Number(value))) return;
      grouped.values[meta.key] = formatValue(Number(value), meta.unit);
      const status = getParamStatus(meta.thresholdKey, Number(value));
      const severity = { moderate: 1, critical: 2 };
      if (severity[status] > (severity[grouped.riskLevel] ?? 0)) grouped.riskLevel = status;
    });

    incidentsByTimestamp.set(timeKey, grouped);
  });
  incidents.push(...[...incidentsByTimestamp.values()]
    .filter((incident) => incident.riskLevel)
    .map((incident) => ({
      ...incident,
      risk: formatRisk(incident.riskLevel),
    })));

  return { pondName: pond.name, parameters, incidents };
}

export function getReportData(
  reportId,
  scope = {},
  liveHistory = [],
  farmData = [],
  now = new Date(),
  aggregateData = null,
  selectedParameterKeys = [],
) {
  const definition = REPORT_DEFINITIONS[reportId];
  if (!definition) return null;
  const parameterKeys = normalizeParameterKeys(selectedParameterKeys);
  const period = getReportPeriod(reportId, now);
  const periodHistory = liveHistory.filter((row) => {
    const timestamp = new Date(row.createdAt).getTime();
    return Number.isFinite(timestamp)
      && timestamp >= period.start.getTime()
      && timestamp < period.endExclusive.getTime();
  });

  const targetFarms = scope.farmId
    ? farmData.filter((farm) => String(farm.id) === String(scope.farmId))
    : farmData;
  const aggregateByPond = new Map(
    (aggregateData?.ponds || []).map((pond) => [String(pond.pondId), pond])
  );

  const farmReports = targetFarms.map((farm) => {
    const targetPonds = scope.pondId
      ? farm.ponds.filter((pond) => String(pond.id) === String(scope.pondId))
      : farm.ponds;
    const ponds = targetPonds.map((pond) => buildPondReport(
      pond,
      periodHistory,
      aggregateByPond.get(String(pond.id)),
      aggregateData,
      parameterKeys,
    ));
    const severity = { normal: 0, moderate: 1, critical: 2, offline: 1 };
    const allStatuses = ponds.flatMap((pond) => pond.parameters.map((parameter) => parameter.status));
    const overallStatus = allStatuses.reduce(
      (worst, status) => (severity[status] > severity[worst] ? status : worst),
      "normal"
    );

    return {
      farmId: farm.id,
      farmName: farm.name,
      owner: farm.owner,
      location: farm.location,
      overallStatus,
      ponds,
    };
  });

  const summary = {
    farmsInReport: farmReports.length,
    normalOverall: farmReports.filter((farm) => farm.overallStatus === "normal").length,
    moderateOverall: farmReports.filter((farm) => farm.overallStatus === "moderate").length,
    criticalOverall: farmReports.filter((farm) => farm.overallStatus === "critical").length,
  };

  return {
    title: definition.title,
    averageLabel: ({
      week: "Weekly Avg",
      day: "Daily Avg",
      month: "Monthly Avg",
      year: "Yearly Avg",
    })[definition.period],
    dateRange: period.dateRange,
    generatedDate: period.generatedDate,
    preparedFor: "BFAR Oriental Mindoro",
    reportId: period.reportId,
    parameterKeys,
    parameterColumns: REPORT_INCIDENT_PARAMETER_COLUMNS.filter((column) => parameterKeys.includes(column.key)),
    summary,
    farms: farmReports,
    isScoped: Boolean(scope.farmId),
  };
}
