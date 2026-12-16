export const REPORT_PARAMETERS = [
  { key: "temperature", label: "Temperature", reportLabel: "Water Temperature", unit: "°C", historyKey: "temp", apiKey: "temperature", thresholdKey: "temp" },
  { key: "phLevel", label: "pH", reportLabel: "pH Level", unit: "", historyKey: "ph", apiKey: "ph", thresholdKey: "ph" },
  { key: "dissolvedOxygen", label: "DO", reportLabel: "Dissolved Oxygen (DO)", unit: "mg/L", historyKey: "do", apiKey: "dissolvedOxygen", thresholdKey: "do" },
  { key: "salinity", label: "Salinity", reportLabel: "Salinity", unit: "ppt", historyKey: "sal", apiKey: "salinity", thresholdKey: "sal" },
];

export const REPORT_INCIDENT_PARAMETER_COLUMNS = [
  { key: "phLevel", label: "pH" },
  { key: "dissolvedOxygen", label: "Dissolved Oxygen" },
  { key: "temperature", label: "Temperature" },
  { key: "salinity", label: "Salinity" },
];
