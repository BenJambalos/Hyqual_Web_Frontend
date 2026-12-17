import { useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleMap, useJsApiLoader, Marker } from "@react-google-maps/api";
import { MapPin, Layers } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { api } from "../api/client";
import { getFarmMonitoringStatus } from "../utils/monitoringStatus";
import { useFarms } from "../hooks/useFarms";
import "./FarmLocationMap.css";

const statusLabel = { normal: "Normal", critical: "Critical", moderate: "Moderate", offline: "Offline" };
const statusColor = { normal: "#1f9d6e", critical: "#dc2626", moderate: "#f59e0b", offline: "#6b7280" };

const CALAPAN_CENTER = { lat: 13.4117, lng: 121.1803 };

function getFarmId(farm) {
  return String(farm.farmId ?? farm.id).replace(/^farm_/, "");
}

function FarmLocationMap() {
  const navigate = useNavigate();
  const mapRef = useRef(null);

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
  });

  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [statusFilter, setStatusFilter] = useState(null);
  const [isSettingLocation, setIsSettingLocation] = useState(false);
  const [pendingLocation, setPendingLocation] = useState(null);
  const [savedLocations, setSavedLocations] = useState({});
  const [savingLocation, setSavingLocation] = useState(false);
  const [locationSaveError, setLocationSaveError] = useState(null);
  const { farms, loading: farmsLoading, error: farmsError } = useFarms();
  const currentUser = JSON.parse(localStorage.getItem("hyqual_user") || "null");
  const canSetLocation = currentUser?.role === "BFAR Admin";

  const farmsWithStatus = farms.filter((farm) => farm.ponds.length > 0).map((farm) => {
    return {
      ...farm,
      ...(savedLocations[getFarmId(farm)] || {}),
      status: getFarmMonitoringStatus(farm.ponds),
    };
  });

  const selectedFarm = farmsWithStatus.find((farm) => getFarmId(farm) === selectedFarmId);

  const visibleFarms = farmsWithStatus.filter((farm) => {
    if (!showOverlay) return false;
    if (statusFilter && farm.status !== statusFilter) return false;
    if (!Number.isFinite(farm.lat) || !Number.isFinite(farm.lng)) return false;
    return true;
  });

  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
  }, []);

  const handleSelectFarm = (farm) => {
    if (isSettingLocation) return;
    setSelectedFarmId(getFarmId(farm));
    if (mapRef.current) {
      if (Number.isFinite(farm.lat) && Number.isFinite(farm.lng)) {
        mapRef.current.panTo({ lat: farm.lat, lng: farm.lng });
        mapRef.current.setZoom(18);
      } else {
        mapRef.current.panTo(CALAPAN_CENTER);
        mapRef.current.setZoom(10);
      }
    }
  };

  const handleStartLocationSelection = () => {
    if (!selectedFarm) return;
    setPendingLocation(
      Number.isFinite(selectedFarm.lat) && Number.isFinite(selectedFarm.lng)
        ? { lat: selectedFarm.lat, lng: selectedFarm.lng }
        : null,
    );
    setLocationSaveError(null);
    setIsSettingLocation(true);
  };

  const handleMapClick = (event) => {
    if (!isSettingLocation || !event.latLng) return;
    setPendingLocation({ lat: event.latLng.lat(), lng: event.latLng.lng() });
    setLocationSaveError(null);
  };

  const handleLocationMarkerDrag = (event) => {
    if (!event.latLng) return;
    setPendingLocation({ lat: event.latLng.lat(), lng: event.latLng.lng() });
    setLocationSaveError(null);
  };

  const handleCancelLocationSelection = () => {
    setIsSettingLocation(false);
    setPendingLocation(null);
    setLocationSaveError(null);
  };

  const handleSaveLocation = async () => {
    if (!selectedFarm || !pendingLocation || savingLocation) return;
    setSavingLocation(true);
    setLocationSaveError(null);
    const farmId = getFarmId(selectedFarm);
    try {
      await api.updateRecord("farms", farmId, {
        latitude: pendingLocation.lat,
        longitude: pendingLocation.lng,
      });
      setSavedLocations((previous) => ({
        ...previous,
        [farmId]: { lat: pendingLocation.lat, lng: pendingLocation.lng },
      }));
      setIsSettingLocation(false);
      setPendingLocation(null);
    } catch (error) {
      setLocationSaveError(error.message || "Unable to save this farm's location.");
    } finally {
      setSavingLocation(false);
    }
  };

  const handleLegendClick = (status) => {
    setStatusFilter((prev) => (prev === status ? null : status));
  };

  if (farmsLoading) return <p style={{ padding: 40 }}>Loading farms...</p>;
  if (farmsError) return <p style={{ padding: 40 }}>Unable to load farms.</p>;
  if (!isLoaded) return <p style={{ padding: 40 }}>Loading map...</p>;

  return (
    <div className={"dashboard-layout" + (isSettingLocation ? " farm-location-selection-active" : "")}>
      {isSettingLocation && <div className="farm-location-selection-backdrop" aria-hidden="true" />}
      <Sidebar />

      <main className="dashboard-main">
        <div className="dashboard-header">
          <div>
            <h1>Farm Locations</h1>
          </div>
        </div>

        <div className="flm-grid">
          {/* MAP */}
          <div className="map-card flm-map-card">
            <div className="map-card-header">
              <div className="map-card-title">
                <MapPin size={16} />
                <span>Calapan City overview</span>
                {isSettingLocation && selectedFarm && (
                  <span className="location-selection-title-hint">
                    Click the map to set {selectedFarm.name}&apos;s location
                  </span>
                )}
              </div>
              {isSettingLocation ? (
                <div className="location-selection-actions">
                  <button
                    className="location-save-btn"
                    onClick={handleSaveLocation}
                    disabled={!selectedFarm || !pendingLocation || savingLocation}
                  >
                    {savingLocation ? "Saving..." : "Save location"}
                  </button>
                  <button
                    className="location-cancel-btn"
                    onClick={handleCancelLocationSelection}
                    disabled={savingLocation}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  className={"overlay-btn" + (showOverlay ? " overlay-btn-active" : "")}
                  onClick={() => setShowOverlay(!showOverlay)}
                >
                  <Layers size={14} />
                  Status overlay
                </button>
              )}
            </div>

            <div className="flm-map-viewport">
              <GoogleMap
                mapContainerStyle={{ width: "100%", height: "100%" }}
                center={CALAPAN_CENTER}
                zoom={13}
                onLoad={onMapLoad}
                onClick={isSettingLocation ? handleMapClick : undefined}
                options={{
                  mapTypeId: "satellite",
                  streetViewControl: false,
                  mapTypeControl: false,
                  fullscreenControl: false,
                  draggableCursor: isSettingLocation ? "crosshair" : undefined,
                }}
              >
                {visibleFarms.map((farm) => (
                  <Marker
                    key={getFarmId(farm)}
                    position={{ lat: farm.lat, lng: farm.lng }}
                    onClick={() => {
                      if (isSettingLocation) {
                        setPendingLocation({ lat: farm.lat, lng: farm.lng });
                      } else {
                        handleSelectFarm(farm);
                      }
                    }}
                    icon={{
                      path: window.google.maps.SymbolPath.CIRCLE,
                      fillColor: statusColor[farm.status],
                      fillOpacity: 1,
                      strokeColor: "#ffffff",
                      strokeWeight: 2,
                      scale: getFarmId(farm) === selectedFarmId ? 11 : 8,
                    }}
                  />
                ))}
                {isSettingLocation && selectedFarm && pendingLocation && (
                  <Marker
                    position={pendingLocation}
                    draggable
                    onDragEnd={handleLocationMarkerDrag}
                    title={`${selectedFarm.name} location`}
                  />
                )}
              </GoogleMap>

              {isSettingLocation && selectedFarm && (
                <div className="location-selection-help" role="status">
                  <p>Click the map to set {selectedFarm.name}&apos;s location. Drag the pin to adjust it.</p>
                  {pendingLocation && (
                    <p className="location-selection-coordinates">
                      {pendingLocation.lat.toFixed(6)}, {pendingLocation.lng.toFixed(6)}
                    </p>
                  )}
                  {locationSaveError && <p className="location-save-error" role="alert">{locationSaveError}</p>}
                </div>
              )}

              {/* SELECTED FARM POPUP — floats over the map, independent of marker position */}
              {selectedFarm && !isSettingLocation && (
                <div className="selected-farm-popup">
                  <p className="selected-farm-label">SELECTED FARM</p>
                  <h3>{selectedFarm.name}</h3>
                  <p className="selected-farm-location">
                    {Number.isFinite(selectedFarm.lat) && Number.isFinite(selectedFarm.lng)
                      ? selectedFarm.location
                      : "Location not set"}
                  </p>
                  <span className={"status-pill status-pill-" + selectedFarm.status}>
                    {statusLabel[selectedFarm.status]}
                  </span>
                  {canSetLocation && (
                    <button className="set-location-btn" onClick={handleStartLocationSelection}>
                      <MapPin size={14} />
                      Set location on map
                    </button>
                  )}
                  <button
                    className="view-farm-btn"
                    onClick={() => navigate(`/multi-farm/${getFarmId(selectedFarm)}`)}
                  >
                    View Farm
                  </button>
                </div>
              )}

              {!isSettingLocation && <div className="map-legend">
                <button
                  className={"legend-btn" + (statusFilter === "normal" ? " legend-btn-active" : "")}
                  onClick={() => handleLegendClick("normal")}
                >
                  <span className="legend-dot legend-normal" /> Normal
                </button>
                <button
                  className={"legend-btn" + (statusFilter === "critical" ? " legend-btn-active" : "")}
                  onClick={() => handleLegendClick("critical")}
                >
                  <span className="legend-dot legend-critical" /> Critical
                </button>
                <button
                  className={"legend-btn" + (statusFilter === "moderate" ? " legend-btn-active" : "")}
                  onClick={() => handleLegendClick("moderate")}
                >
                  <span className="legend-dot legend-moderate" /> Moderate
                </button>
                <button
                  className={"legend-btn" + (statusFilter === "offline" ? " legend-btn-active" : "")}
                  onClick={() => handleLegendClick("offline")}
                >
                  <span className="legend-dot legend-offline" /> Offline
                </button>
              </div>}
            </div>
          </div>

          {/* FARM LIST */}
          <div className="farm-list-panel">
            <h3 className="farm-list-header">All farms ({farmsWithStatus.length})</h3>

            {farmsWithStatus.map((farm) => (
              <div
                key={getFarmId(farm)}
                className={"farm-list-item" + (getFarmId(farm) === selectedFarmId ? " farm-list-item-active" : "")}
                onClick={() => handleSelectFarm(farm)}
              >
                <div>
                  <p className="farm-list-name">{farm.name}</p>
                  <p className="farm-list-location">{farm.location.split(",")[0]}</p>
                </div>
                <span className={"farm-list-status status-text-" + farm.status}>
                  {statusLabel[farm.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default FarmLocationMap;