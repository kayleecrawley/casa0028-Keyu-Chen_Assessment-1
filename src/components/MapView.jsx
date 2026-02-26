import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";

function getColor(v, breaks) {
  if (v == null || Number.isNaN(v)) return "#cccccc";
  if (v <= breaks[0]) return "#d9f0a3";
  if (v <= breaks[1]) return "#addd8e";
  if (v <= breaks[2]) return "#78c679";
  if (v <= breaks[3]) return "#41ab5d";
  return "#238443";
}

export default function MapView({ geojson, selectedId, onSelect, breaks, unitLabel, title }) {
  return (
    <MapContainer
      center={[51.5074, -0.1278]}
      zoom={10}
      style={{ height: "100%", width: "100%" }}
    >
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <GeoJSON
        data={geojson}
        style={(f) => {
          const p = f.properties || {};
          const code = p.gss_code ?? p.GSS_CODE ?? p.gsscode ?? p.CODE ?? p.code;
          const isSelected = code === selectedId;
          const v = p.value;

          return {
            color: isSelected ? "#000" : "#555",
            weight: isSelected ? 2 : 1,
            fillColor: getColor(v, breaks),
            fillOpacity: 0.75,
          };
        }}
        onEachFeature={(feature, layer) => {
          const p = feature.properties || {};
          const code = p.gss_code ?? p.GSS_CODE ?? p.gsscode ?? p.CODE ?? p.code;
          const name = p.name ?? p.NAME ?? p.borough ?? p.BOROUGH ?? "Unknown";
          const value = p.value;

          const valueText =
            typeof value === "number" && Number.isFinite(value)
              ? `${value.toFixed(2)} ${unitLabel}`
              : "N/A";

          layer.bindTooltip(
            `<b>${title}</b><br/>${name}<br/>${code ?? ""}<br/>Value: ${valueText}`
          );

          layer.on("click", () => code && onSelect(code));
        }}
      />
    </MapContainer>
  );
}