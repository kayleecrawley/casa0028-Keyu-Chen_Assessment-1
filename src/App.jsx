import { useEffect, useMemo, useState } from "react";
import Controls from "./components/Controls.jsx";
import Legend from "./components/Legend.jsx";
import MapView from "./components/MapView.jsx";
import SummaryChart from "./components/SummaryChart.jsx";
import ImdScatter from "./components/ImdScatter.jsx";

const YEARS = [2013, 2016, 2019, 2025, 2030];

export default function App() {
  const [boroughGeo, setBoroughGeo] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);

  const [pollutant, setPollutant] = useState("NO2"); // "NO2" | "PM25"
  const [yearIndex, setYearIndex] = useState(2); // default 2019
  const [selectedId, setSelectedId] = useState(null);

  const year = YEARS[yearIndex];
  const unit = pollutant === "NO2" ? "µg/m³ (NO₂)" : "µg/m³ (PM2.5)";

  useEffect(() => {
    const BASE = import.meta.env.BASE_URL;

    Promise.all([
      fetch(`${BASE}data/boroughs.geojson`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load boroughs.geojson: ${r.status}`);
        return r.json();
      }),
      fetch(`${BASE}data/metrics.json`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load metrics.json: ${r.status}`);
        return r.json();
      }),
    ])
      .then(([geo, met]) => {
        setBoroughGeo(geo);
        setMetrics(met);
        setError(null);

        // Default selection: first available borough code in metrics (if not already selected)
        const first = met?.[0]?.gss_code ?? null;
        setSelectedId((prev) => prev ?? first);
      })
      .catch((e) => {
        console.error(e);
        setError(String(e.message ?? e));
      });
  }, []);

  const viewModel = useMemo(() => {
    if (!boroughGeo || !metrics) return null;

    // Filter by pollutant + year
    const filtered = metrics.filter(
      (d) => d.pollutant === pollutant && Number(d.year) === Number(year)
    );

    // Index by borough code
    const byCode = new Map(filtered.map((d) => [d.gss_code, d]));

    // Attach values to GeoJSON features (tolerant to property name variations)
    const features = (boroughGeo.features ?? []).map((f) => {
      const p = f.properties ?? {};
      const code =
        p.gss_code ?? p.GSS_CODE ?? p.gsscode ?? p.CODE ?? p.code ?? null;
      const name =
        p.name ?? p.NAME ?? p.borough ?? p.BOROUGH ?? "Unknown";

      const row = code ? byCode.get(code) : null;

      return {
        ...f,
        properties: {
          ...p,
          gss_code: code,
          name,
          value: row?.value ?? null,
          imd_score: row?.imd_score ?? null,
        },
      };
    });

    // Choropleth breaks: equal-interval (5 classes)
    const values = filtered
      .map((d) => d.value)
      .filter((v) => typeof v === "number" && Number.isFinite(v))
      .sort((a, b) => a - b);

    const min = values[0];
    const max = values[values.length - 1];

    const breaks =
      values.length >= 2 && typeof min === "number" && typeof max === "number" && max > min
        ? (() => {
            const step = (max - min) / 5;
            return [min + step, min + step * 2, min + step * 3, min + step * 4];
          })()
        : [min ?? 0, min ?? 0, min ?? 0, min ?? 0];

    // Top 10 for bar chart
    const top10 = [...filtered]
      .filter((d) => typeof d.value === "number" && Number.isFinite(d.value))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
      .map((d) => ({ id: d.gss_code, name: d.borough, value: d.value }));

    // Scatter data (still included; primary narrative is spatial pattern)
    const scatter = filtered
      .filter(
        (d) =>
          typeof d.imd_score === "number" &&
          Number.isFinite(d.imd_score) &&
          typeof d.value === "number" &&
          Number.isFinite(d.value)
      )
      .map((d) => ({
        gss_code: d.gss_code,
        borough: d.borough,
        imd_score: d.imd_score,
        value: d.value,
      }));

    const selected = selectedId ? byCode.get(selectedId) : null;

    return {
      year,
      pollutant,
      unit,
      geojson: { ...boroughGeo, features },
      top10,
      scatter,
      breaks,
      min,
      max,
      selected,
    };
  }, [boroughGeo, metrics, pollutant, year, selectedId]);

  if (error) {
    return (
      <div style={{ padding: 16, fontFamily: "system-ui" }}>
        <h2 style={{ marginTop: 0 }}>Data Loading Error</h2>
        <p style={{ lineHeight: 1.4 }}>{error}</p>
        <p style={{ fontSize: 13, opacity: 0.85, lineHeight: 1.5 }}>
          Checklist:
          <br />
          1) Ensure <code>public/data/metrics.json</code> exists and is reachable.
          <br />
          2) Ensure <code>public/data/boroughs.geojson</code> exists and is reachable.
        </p>
      </div>
    );
  }

  if (!viewModel) {
    return <div style={{ padding: 16 }}>Loading datasets…</div>;
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "400px 1fr", height: "100vh" }}>
      <aside style={{ padding: 16, borderRight: "1px solid #eee", overflow: "auto" }}>
        <h2 style={{ margin: 0 }}>London Air Spatial Pattern Explorer</h2>

        <p style={{ lineHeight: 1.4, marginTop: 8 }}>
          This single-page site highlights spatial variation in air pollution across London boroughs.
          Switch pollutants and scenario years to observe how the spatial pattern changes.
        </p>

        {/* Purpose / How to use / What to look for (spatial focus) */}
        <div style={{ marginTop: 10, fontSize: 13, lineHeight: 1.5 }}>
          <h3 style={{ margin: "10px 0 6px" }}>How to use</h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Use the pollutant selector and year slider to update the map and charts.</li>
            <li>Click a borough (map), a bar (Top 10), or a point (scatter) to inspect details.</li>
          </ul>

          <h3 style={{ margin: "10px 0 6px" }}>What to look for</h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            <li>Which boroughs persist in the highest pollution bands?</li>
            <li>Do hotspots cluster geographically (e.g., inner vs outer London)?</li>
            <li>How does the pattern shift across pollutants and years?</li>
          </ul>
        </div>

        <hr />

        <Controls
          pollutant={pollutant}
          setPollutant={setPollutant}
          yearIndex={yearIndex}
          setYearIndex={setYearIndex}
          years={YEARS}
        />

        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 10 }}>
          Value range:{" "}
          {typeof viewModel.min === "number" ? viewModel.min.toFixed(2) : "N/A"} –{" "}
          {typeof viewModel.max === "number" ? viewModel.max.toFixed(2) : "N/A"}{" "}
          {viewModel.unit}
        </div>

        <div style={{ marginTop: 10 }}>
          <Legend
            breaks={viewModel.breaks}
            unitLabel={viewModel.unit}
            title={`Choropleth legend (${viewModel.pollutant}, ${viewModel.year})`}
          />
        </div>

        <hr />

        <h3>Top 10 Boroughs</h3>
        <SummaryChart
          data={viewModel.top10}
          selectedId={selectedId}
          onSelect={setSelectedId}
          unitLabel={viewModel.unit}
        />

        <hr />

        <h3>IMD vs Pollution (context)</h3>
        <ImdScatter
          data={viewModel.scatter}
          selectedId={selectedId}
          onSelect={setSelectedId}
          unitLabel={viewModel.unit}
        />

        <hr />

        <h3>Selected Borough</h3>
        {viewModel.selected ? (
          <div style={{ fontSize: 13, lineHeight: 1.5 }}>
            <div>
              <b>{viewModel.selected.borough}</b>
            </div>
            <div>Code: {viewModel.selected.gss_code}</div>
            <div>
              Value: {Number(viewModel.selected.value).toFixed(2)} {viewModel.unit}
            </div>
            <div>IMD score: {Number(viewModel.selected.imd_score).toFixed(2)}</div>
          </div>
        ) : (
          <p>Click a borough on the map, a bar in Top 10, or a point in the scatter plot.</p>
        )}

        <hr />

        <div style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.45 }}>
          <b>Data sources</b>: London Borough boundaries (GLA GIS); LAEI 2019 (annual mean
          concentrations); IMD 2019 (borough summary measures).
        </div>
      </aside>

      <main style={{ height: "100%" }}>
        <MapView
          geojson={viewModel.geojson}
          selectedId={selectedId}
          onSelect={setSelectedId}
          breaks={viewModel.breaks}
          unitLabel={viewModel.unit}
          title={`London boroughs — ${viewModel.pollutant} (${viewModel.year})`}
        />
      </main>
    </div>
  );
}