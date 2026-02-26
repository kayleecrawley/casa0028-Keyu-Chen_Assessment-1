export default function Controls({
  pollutant,
  setPollutant,
  yearIndex,
  setYearIndex,
  years,
}) {
  const year = years[yearIndex];

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <label>
        <div style={{ fontSize: 12, opacity: 0.85 }}>Pollutant</div>
        <select
          value={pollutant}
          onChange={(e) => setPollutant(e.target.value)}
          style={{ width: "100%" }}
        >
          <option value="NO2">NO₂ (annual mean)</option>
          <option value="PM25">PM2.5 (annual mean)</option>
        </select>
      </label>

      <label>
        <div style={{ fontSize: 12, opacity: 0.85 }}>Year (LAEI scenarios)</div>
        <input
          type="range"
          min="0"
          max={years.length - 1}
          step="1"
          value={yearIndex}
          onChange={(e) => setYearIndex(Number(e.target.value))}
          style={{ width: "100%" }}
        />
        <div>{year}</div>
      </label>
    </div>
  );
}