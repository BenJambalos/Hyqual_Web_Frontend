import { useEffect, useRef, useState } from "react";
import { Calendar, FileText, Download, ChevronDown, Eye } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import Sidebar from "../components/Sidebar";
import DateRangeModal from "../components/DateRangeModal";
import ReportPreview from "../components/ReportPreview";
import { summaryReports, availableFormats } from "../config/reportDefinitions";
import "./ReportsAnalytics.css";
import { getReportData } from "../utils/reportPreview";
import { buildReportBlob, exportReport, formatFileSize } from "../utils/reportExport";
import { useFarms } from "../hooks/useFarms";
import { useLiveReading } from "../hooks/useLiveReading";
import {
  buildAnalytics,
  getDefaultHistoryDateRange,
  filterHistoryByDateRange,
  formatDateRange,
} from "../utils/reportAnalytics";
import { useReportReadings } from "../hooks/useReportReadings";
import { REPORT_PARAMETERS } from "../utils/reportParameters";

const statusFilters = ["All", "Normal", "Critical", "Moderate", "Offline"];

const filterKeyMap = { Normal: "normal", Critical: "critical", Moderate: "moderate", Offline: "offline" };
const parameterFilterOrder = ["phLevel", "salinity", "temperature", "dissolvedOxygen"];
const parameterFilters = parameterFilterOrder
  .map((key) => REPORT_PARAMETERS.find((parameter) => parameter.key === key))
  .filter(Boolean);
const allParameterKeys = REPORT_PARAMETERS.map((parameter) => parameter.key);

function ReportsAnalytics() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [showDateModal, setShowDateModal] = useState(false);
  const [customRange, setCustomRange] = useState(null);
  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [previewReportId, setPreviewReportId] = useState(null);
  const [selectedFarmId, setSelectedFarmId] = useState("all");
  const [selectedParameterKeys, setSelectedParameterKeys] = useState([]);
  const [farmSearchQuery, setFarmSearchQuery] = useState("");
  const [isFarmDropdownOpen, setIsFarmDropdownOpen] = useState(false);
  const farmDropdownRef = useRef(null);
  const { farms, loading: farmsLoading, error: farmsError } = useFarms();
  const { history: liveHistory, loading: liveHistoryLoading, error: liveHistoryError } = useLiveReading(
    undefined,
    selectedFarmId === "all" ? undefined : selectedFarmId,
  );
  const weeklyReadings = useReportReadings(1);
  const dailyReadings = useReportReadings(3);
  const monthlyReadings = useReportReadings(5);
  const yearlyReadings = useReportReadings(6);
  const reportReadingsById = {
    1: weeklyReadings,
    3: dailyReadings,
    5: monthlyReadings,
    6: yearlyReadings,
  };
  const defaultRange = getDefaultHistoryDateRange(liveHistory);
  const displayedRange = customRange || defaultRange;
  const rangedHistory = customRange
    ? filterHistoryByDateRange(liveHistory, customRange)
    : filterHistoryByDateRange(liveHistory, defaultRange);
  const effectiveParameterKeys = selectedParameterKeys.length ? selectedParameterKeys : allParameterKeys;
  const selectedParameterLabels = parameterFilters
    .filter((parameter) => effectiveParameterKeys.includes(parameter.key))
    .map((parameter) => parameter.label)
    .join(", ");
  const { trend: trendData, distribution: statusDistribution } = buildAnalytics(
    rangedHistory,
    effectiveParameterKeys,
  );
  const dateRangeLabel = displayedRange
    ? formatDateRange(displayedRange.from, displayedRange.to)
    : "No readings";
  const [selectedFormats, setSelectedFormats] = useState(
    Object.fromEntries(summaryReports.map((r) => [r.id, r.defaultFormat]))
  );
  const matchingFarms = farms.filter((farm) =>
    farm.name.toLocaleLowerCase().includes(farmSearchQuery.trim().toLocaleLowerCase())
  );
  const selectedFarm = farms.find((farm) => farm.id === selectedFarmId);
  const reportScope = selectedFarmId === "all" ? {} : { farmId: selectedFarmId };
  const reportMetadata = Object.fromEntries(summaryReports.map((report) => {
    const readings = reportReadingsById[report.id];
    const data = readings?.data && getReportData(
      report.id,
      reportScope,
      [],
      farms,
      undefined,
      readings.data,
      effectiveParameterKeys,
    );
    return [report.id, {
      dateRange: data?.dateRange || (readings?.loading ? "Loading..." : readings?.error ? "Unable to load" : "—"),
      size: data ? formatFileSize(buildReportBlob(data, selectedFormats[report.id]).size) : "—",
    }];
  }));

  const activeChartKeys =
    activeFilter === "All"
      ? ["normal", "critical", "moderate", "offline"]
      : [filterKeyMap[activeFilter]];

  useEffect(() => {
    if (!isFarmDropdownOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!farmDropdownRef.current?.contains(event.target)) {
        setIsFarmDropdownOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsFarmDropdownOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFarmDropdownOpen]);

  const filteredDistribution =
    activeFilter === "All"
      ? statusDistribution
      : statusDistribution.filter((s) => s.label === activeFilter);

  const handleFormatSelect = (reportId, format) => {
    setSelectedFormats((prev) => ({ ...prev, [reportId]: format }));
    setOpenDropdownId(null);
  };

  const handleParameterToggle = (parameterKey) => {
    setSelectedParameterKeys((current) => {
      const selected = current.length ? current : allParameterKeys;
      return selected.includes(parameterKey)
        ? selected.filter((key) => key !== parameterKey)
        : [...selected, parameterKey];
    });
  };

  const handlePreview = (report) => {
    setPreviewReportId(report.id);
  };

  const handleDownload = (report) => {
    const format = selectedFormats[report.id];
    const readings = reportReadingsById[report.id];
    if (readings?.loading) {
      alert("Report readings are still loading. Please try again shortly.");
      return;
    }
    if (readings?.error || !readings?.data) {
      alert("Unable to load report readings. Please refresh the page and try again.");
      return;
    }
    const fullData = getReportData(
      report.id,
      reportScope,
      liveHistory,
      farms,
      undefined,
      readings.data,
      effectiveParameterKeys,
    );

    if (!fullData) {
      alert("No data available to export for this report yet.");
      return;
    }

    exportReport(fullData, format);
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        {farmsLoading ? <p style={{ padding: 40 }}>Loading farms...</p> : farmsError ? <p style={{ padding: 40 }}>Unable to load farms.</p> : (
        previewReportId ? (
          <ReportPreview
            reportId={previewReportId}
            scope={reportScope}
            farmData={farms}
            selectedParameterKeys={effectiveParameterKeys}
            onClose={() => setPreviewReportId(null)}
          />
        ) : (
          <>
            <div className="dashboard-header">
              <div>
                <h1>Reports &amp; Analytics</h1>
              </div>
            </div>

            <div className="filter-pills" style={{ marginBottom: 20 }}>
              {statusFilters.map((f) => (
                <button
                  key={f}
                  className={"filter-pill" + (activeFilter === f ? " filter-pill-active" : "")}
                  onClick={() => setActiveFilter(f)}
                >
                  {f}
                </button>
              ))}
              <div className="summary-parameter-filter" role="group" aria-label="Filter by parameter">
                <span>Parameters</span>
                <div className="summary-parameter-options">
                  {parameterFilters.map((parameter) => {
                    const isSelected = effectiveParameterKeys.includes(parameter.key);
                    return (
                      <button
                        type="button"
                        key={parameter.key}
                        className={"filter-pill" + (isSelected ? " filter-pill-active" : "")}
                        aria-pressed={isSelected}
                        onClick={() => handleParameterToggle(parameter.key)}
                      >
                        {parameter.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="summary-farm-filter">
                <span>Farm</span>
                <div className="summary-farm-dropdown" ref={farmDropdownRef}>
                  <button
                    type="button"
                    className="summary-farm-trigger"
                    aria-label="Filter reports by farm"
                    aria-haspopup="listbox"
                    aria-expanded={isFarmDropdownOpen}
                    onClick={() => {
                      setFarmSearchQuery("");
                      setIsFarmDropdownOpen((isOpen) => !isOpen);
                    }}
                  >
                    <span>{selectedFarmId === "all" ? "All farms" : selectedFarm?.name ?? "Select farm"}</span>
                    <ChevronDown size={14} />
                  </button>
                  {isFarmDropdownOpen && (
                    <div className="summary-farm-menu">
                      <input
                        type="search"
                        aria-label="Search farms"
                        placeholder="Search farms..."
                        value={farmSearchQuery}
                        onChange={(event) => setFarmSearchQuery(event.target.value)}
                      />
                      <div className="summary-farm-options" role="listbox" aria-label="Farms">
                        <button
                          type="button"
                          role="option"
                          aria-selected={selectedFarmId === "all"}
                          className="summary-farm-option"
                          onClick={() => {
                            setSelectedFarmId("all");
                            setIsFarmDropdownOpen(false);
                          }}
                        >
                          All farms
                        </button>
                        {matchingFarms.map((farm) => (
                          <button
                            type="button"
                            role="option"
                            aria-selected={selectedFarmId === farm.id}
                            className="summary-farm-option"
                            key={farm.id}
                            onClick={() => {
                              setSelectedFarmId(farm.id);
                              setIsFarmDropdownOpen(false);
                            }}
                          >
                            {farm.name}
                          </button>
                        ))}
                        {!matchingFarms.length && (
                          <p className="summary-farm-empty">No matching farms</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="reports-grid">
              <div className="chart-card">
                <div className="chart-card-header">
                  <div>
                    <h3>Parameter Status Trend</h3>
                    <p>{selectedFarm?.name || "All monitored farms"} · {selectedParameterLabels}</p>
                  </div>
                  <div className="trend-date-control">
                    <span className="trend-date-range">{dateRangeLabel}</span>
                    <button className="icon-btn" aria-label="Select trend date range" onClick={() => setShowDateModal(true)}>
                      <Calendar size={16} />
                    </button>
                  </div>
                </div>
                {trendData.length ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                      <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      {activeChartKeys.map((key) => (
                        <Area
                          key={key}
                          type="monotone"
                          dataKey={key}
                          stroke={statusDistribution.find((status) => status.key === key)?.color}
                          fill={statusDistribution.find((status) => status.key === key)?.color}
                          fillOpacity={0.15}
                          strokeWidth={2}
                        />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                ) : liveHistoryError ? (
                  <p className="chart-empty-note">Unable to load readings for this farm.</p>
                ) : liveHistoryLoading ? (
                  <p className="chart-empty-note">Loading readings...</p>
                ) : (
                  <p className="chart-empty-note">No readings in this date range.</p>
                )}
              </div>

              <div className="distribution-card">
                <h3>Farm status distribution</h3>
                <p className="distribution-subtitle">{selectedParameterLabels}</p>

                {filteredDistribution.map((s) => (
                  <div className="distribution-row" key={s.label}>
                    <div className="distribution-top">
                      <span>{s.label}</span>
                      <span>{s.percent}%</span>
                    </div>
                    <div className="distribution-bar-track">
                      <div
                        className="distribution-bar-fill"
                        style={{ width: `${s.percent}%`, background: s.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="summary-reports-card">
              <div className="summary-reports-header">
                <h3>Summary reports</h3>
              </div>

              {summaryReports.map((report) => (
                <div className="report-item" key={report.id}>
                  <span className="icon-box icon-box-green">
                    <FileText size={18} />
                  </span>

                  <div className="report-info">
                    <p className="report-title">{report.title}</p>
                    <p className="report-meta">
                      Date range: {reportMetadata[report.id]?.dateRange} | File size: {reportMetadata[report.id]?.size}
                    </p>
                  </div>

                  <div className="report-actions">
                    <button className="row-action-btn" onClick={() => handlePreview(report)}>
                      <Eye size={16} />
                    </button>

                    <div className="format-dropdown-wrapper">
                      <button
                        className="format-dropdown-btn"
                        onClick={() => setOpenDropdownId(openDropdownId === report.id ? null : report.id)}
                      >
                        {selectedFormats[report.id]} <ChevronDown size={14} />
                      </button>

                      {openDropdownId === report.id && (
                        <div className="format-dropdown-menu">
                          {availableFormats.map((fmt) => (
                            <button
                              key={fmt}
                              className="format-dropdown-item"
                              onClick={() => handleFormatSelect(report.id, fmt)}
                            >
                              {fmt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button className="download-btn" onClick={() => handleDownload(report)}>
                      <Download size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ))}
      </main>

      {showDateModal && (
        <DateRangeModal
          onClose={() => setShowDateModal(false)}
          initialRange={customRange || defaultRange}
          onApply={(from, to) => setCustomRange({ from, to })}
        />
      )}
    </div>
  );
}

export default ReportsAnalytics;