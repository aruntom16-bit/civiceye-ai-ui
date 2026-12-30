import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { priorityColor } from "../utils/format";

const DEFAULT_CENTER = [12.9716, 77.5946]; // Bengaluru default center

export default function LeafletMap({
  pins = [],
  heatmap = false,
  selectedId = null,
  onSelectPin,
  pickerMode = false,
  pickerCoords = null,
  onPickCoords,
  className = "map-canvas",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const startCenter = pickerCoords
      ? [pickerCoords.lat, pickerCoords.lng]
      : DEFAULT_CENTER;

    const map = L.map(containerRef.current, {
      center: startCenter,
      zoom: pickerMode ? 14 : 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 19,
    }).addTo(map);

    map.zoomControl.setPosition("topright");
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    if (pickerMode && onPickCoords) {
      map.on("click", (e) => {
        onPickCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markers & heatmap rings
  useEffect(() => {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.clearLayers();

    if (pickerMode) {
      if (pickerCoords) {
        L.circleMarker([pickerCoords.lat, pickerCoords.lng], {
          radius: 9,
          color: "#ffffff",
          weight: 3,
          fillColor: "#2563eb",
          fillOpacity: 1,
        }).addTo(layer);
        map.panTo([pickerCoords.lat, pickerCoords.lng], { animate: true });
      }
      return;
    }

    if (heatmap) {
      pins.forEach((p) => {
        const intensity = Math.max(0.2, Math.min(1, (p.severity_score || 40) / 100));
        L.circle([p.latitude, p.longitude], {
          radius: 240 + intensity * 260,
          stroke: false,
          fillColor: priorityColor(p.priority),
          fillOpacity: 0.14 + intensity * 0.16,
        }).addTo(layer);
      });
    }

    const bounds = [];
    pins.forEach((p) => {
      const color =
        p.workflow_status === "resolved" ? "#10b981" : priorityColor(p.priority);
      const isSelected = p.id === selectedId;
      const marker = L.circleMarker([p.latitude, p.longitude], {
        radius: isSelected ? 11 : 8,
        color: isSelected ? "#0f172a" : "#ffffff",
        weight: isSelected ? 3 : 2.5,
        fillColor: color,
        fillOpacity: 0.95,
      }).addTo(layer);

      marker.on("click", () => {
        if (onSelectPin) onSelectPin(p);
      });
      marker.bindTooltip(`${p.tracking_code} · ${Math.round(p.severity_score)}/100`, {
        direction: "top",
        offset: [0, -8],
      });
      bounds.push([p.latitude, p.longitude]);
    });

    if (bounds.length > 0 && !selectedId) {
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
    }
  }, [pins, heatmap, selectedId, pickerMode, pickerCoords, onSelectPin]);

  return <div ref={containerRef} className={className} />;
}
