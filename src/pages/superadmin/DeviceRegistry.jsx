import { useState, useMemo } from "react";
import { Search, Wifi, WifiOff, UserPlus, Trash2 } from "lucide-react";
import SuperadminSidebar from "../../components/SuperadminSidebar";
import ConfirmModal from "../../components/ConfirmModal";
import Modal from "../../components/Modal";
import { api } from "../../api/client";
import { useDeviceStatus } from "../../hooks/useDeviceStatus";
import { getDeviceConnectivityLabel, useDevices } from "../../hooks/useDevices";
import { useFarms } from "../../hooks/useFarms";
import { LIVE_DEVICE_TARGET } from "../../config/liveDeviceConfig";
import "../Dashboard.css";
import "./SuperadminOverview.css";
import "./DeviceRegistry.css";

const filters = ["All", "Online", "Offline", "Unassigned", "Inactive"];

function DeviceRegistry() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDevice, setShowAddDevice] = useState(false);
  const [deviceToDeactivate, setDeviceToDeactivate] = useState(null);
  const [deviceForm, setDeviceForm] = useState({ deviceName: "", farmId: "", pondId: "" });
  const [formError, setFormError] = useState("");
  const [savingDevice, setSavingDevice] = useState(false);
  const { assignment } = useDeviceStatus();
  const { devices, loading: devicesLoading, error: devicesError, refresh: refreshDevices } = useDevices();
  const { farms, loading: farmsLoading, error: farmsError } = useFarms();

  const liveAssignment = assignment || LIVE_DEVICE_TARGET;
  const liveFarm = farms.find((farm) => farm.id === String(liveAssignment.farmId));
  const livePond = liveFarm?.ponds.find((pond) => pond.id === liveAssignment.pondId);

  const enrichedDevices = useMemo(() => {
    return devices.map((device, index) => {
      const deviceFarm = farms.find((f) => f.id === device.farmId);
      const devicePond = deviceFarm?.ponds.find((p) => p.id === device.pondId);
      
      const baseDevice = {
        ...device,
        status: device.status === "inactive"
          ? "Inactive"
          : device.status === "maintenance"
            ? "Maintenance"
            : getDeviceConnectivityLabel(device.connectivityStatus),
        farm: deviceFarm?.name || device.farm || "—",
        pond: devicePond?.name || device.pond || "—",
      };

      if (index !== 0) return baseDevice;

      return {
        ...baseDevice,
        farm: liveFarm?.name || deviceFarm?.name || device.farm || "—",
        pond: livePond?.name || devicePond?.name || device.pond || "—",
      };
    });
  }, [devices, farms, liveFarm, livePond]);

  const loading = devicesLoading || farmsLoading;
  const loadError = devicesError || farmsError;

  const selectedFarm = farms.find((farm) => farm.id === deviceForm.farmId);
  const filteredDevices = enrichedDevices.filter((d) => {
    if (activeFilter === "Unassigned" && d.pondId) return false;
    if (activeFilter !== "All" && activeFilter !== "Unassigned" && d.status !== activeFilter) return false;
    const search = searchTerm.toLowerCase();
    if (![d.name, d.id, d.deviceKey || ""].some((value) => value.toLowerCase().includes(search))) return false;
    return true;
  });

  const handleAddDevice = async (event) => {
    event.preventDefault();
    setFormError("");
    setSavingDevice(true);
    try {
      await api.createRecord("devices", {
        deviceName: deviceForm.deviceName.trim(),
        farmId: deviceForm.farmId,
        pondId: deviceForm.pondId || null,
      });
      setDeviceForm({ deviceName: "", farmId: "", pondId: "" });
      setShowAddDevice(false);
      refreshDevices();
    } catch (error) {
      console.error("Unable to add device:", error);
      setFormError(error.message || "Unable to add this device.");
    } finally {
      setSavingDevice(false);
    }
  };

  const handleDeactivateDevice = async () => {
    await api.deleteRecord("devices", deviceToDeactivate.id);
    setDeviceToDeactivate(null);
    refreshDevices();
  };

  return (
    <div className="dashboard-layout">
      <SuperadminSidebar />

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>Device Registry</h1>
          </div>
          <div className="header-actions">
            <span className="superadmin-badge">SUPERADMIN</span>
            <button className="add-user-btn" onClick={() => { setFormError(""); setShowAddDevice(true); }}>
              <UserPlus size={16} /> Add device
            </button>
          </div>
        </div>

        <div className="dr-toolbar">
          <div className="filter-pills">
            {filters.map((f) => (
              <button
                key={f}
                className={"filter-pill" + (activeFilter === f ? " filter-pill-active" : "")}
                onClick={() => setActiveFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="search-box dr-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search device name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="dr-table-card">
          {loadError && <p className="dr-credential-error" role="alert">Unable to load device registry data.</p>}
          <div className="dr-table-header-row">
            <span>DEVICE ID</span>
            <span>DEVICE NAME</span>
            <span>DEVICE KEY</span>
            <span>STATUS</span>
            <span>ASSIGNED FARM</span>
            <span>ASSIGNED POND</span>
            <span>REGISTERED</span>
            <span>ACTION</span>
          </div>

          {loading ? (
            <div className="dr-loading">Loading devices...</div>
          ) : (
            <>
              {filteredDevices.map((device) => (
                <div className="dr-table-row" key={device.id}>
                  <span>{device.id}</span>
                  <span>{device.name}</span>
                  <span className="dr-device-key">{device.deviceKey || "—"}</span>

                  <span>
                    <span className={"device-status-pill device-status-" + device.status.toLowerCase()}>
                      {device.status === "Online" && <Wifi size={12} />}
                      {device.status === "Offline" && <WifiOff size={12} />}
                      {device.status}
                    </span>
                  </span>

                  <span className="dr-muted">{device.farm || "—"}</span>
                  <span className="dr-muted">{device.pond || "—"}</span>
                  <span className="dr-muted">{device.registered || "—"}</span>
                  <span>
                    {device.status !== "Inactive" && (
                      <button
                        className="dr-deactivate-btn"
                        aria-label={`Deactivate device ${device.id}`}
                        title="Deactivate device"
                        onClick={() => setDeviceToDeactivate(device)}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </span>
                </div>
              ))}

              {filteredDevices.length === 0 && (
                <p className="dr-empty">No devices match this filter.</p>
              )}
            </>
          )}
        </div>
      </main>

      {showAddDevice && (
        <Modal onClose={() => setShowAddDevice(false)}>
          <form className="dr-device-form" onSubmit={handleAddDevice}>
            <h2>Add device</h2>
            <label>
              Device name
              <input
                autoFocus
                required
                maxLength={100}
                value={deviceForm.deviceName}
                onChange={(event) => setDeviceForm((current) => ({ ...current, deviceName: event.target.value }))}
                placeholder="e.g. Pond 1 sensor"
              />
            </label>
            <label>
              Farm
              <select
                required
                value={deviceForm.farmId}
                onChange={(event) => setDeviceForm((current) => ({ ...current, farmId: event.target.value, pondId: "" }))}
              >
                <option value="">Select a farm</option>
                {farms.map((farm) => <option key={farm.id} value={farm.id}>{farm.name}</option>)}
              </select>
            </label>
            <label>
              Pond <span className="dr-optional">(optional)</span>
              <select
                value={deviceForm.pondId}
                onChange={(event) => setDeviceForm((current) => ({ ...current, pondId: event.target.value }))}
                disabled={!selectedFarm}
              >
                <option value="">No pond assigned</option>
                {selectedFarm?.ponds.map((pond) => <option key={pond.id} value={pond.id}>{pond.name}</option>)}
              </select>
            </label>
            {formError && <p className="dr-credential-error" role="alert">{formError}</p>}
            {farmsError && <p className="dr-credential-error" role="alert">Unable to load farms. Try again before adding a device.</p>}
            {!farmsLoading && farms.length === 0 && !farmsError && (
              <p className="dr-credential-error" role="alert">Create a farm before adding a device.</p>
            )}
            <div className="dr-form-actions">
              <button type="button" className="dr-cancel-btn" onClick={() => setShowAddDevice(false)} disabled={savingDevice}>Cancel</button>
              <button type="submit" className="add-user-btn" disabled={savingDevice || farmsLoading || farms.length === 0 || Boolean(farmsError)}>
                {savingDevice ? "Adding..." : "Add device"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {deviceToDeactivate && (
        <ConfirmModal
          title="Deactivate device?"
          message={`Device ${deviceToDeactivate.id} will no longer be able to send data. Its existing readings will be kept.`}
          confirmLabel="Deactivate"
          danger
          onConfirm={handleDeactivateDevice}
          onClose={() => setDeviceToDeactivate(null)}
        />
      )}
    </div>
  );
}

export default DeviceRegistry;