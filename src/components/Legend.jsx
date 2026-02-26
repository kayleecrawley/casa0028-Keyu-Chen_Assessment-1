export default function Legend({ breaks, unitLabel, title }) {
  const colors = ["#d9f0a3", "#addd8e", "#78c679", "#41ab5d", "#238443"];

  const safe = (x) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const b0 = safe(breaks?.[0]);
  const b1 = safe(breaks?.[1]);
  const b2 = safe(breaks?.[2]);
  const b3 = safe(breaks?.[3]);

  if (b0 == null || b1 == null || b2 == null || b3 == null) {
    return (
      <div style={{ fontSize: 12, opacity: 0.9, lineHeight: 1.4 }}>
        <b>{title}</b>
        <div style={{ marginTop: 6 }}>Legend unavailable (no valid breaks).</div>
      </div>
    );
  }

  const fmt = (x) => x.toFixed(2);
  const labels = [
    `≤ ${fmt(b0)}`,
    `${fmt(b0)} – ${fmt(b1)}`,
    `${fmt(b1)} – ${fmt(b2)}`,
    `${fmt(b2)} – ${fmt(b3)}`,
    `> ${fmt(b3)}`,
  ];

  return (
    <div style={{ fontSize: 12, opacity: 0.95, lineHeight: 1.4 }}>
      <b>{title}</b>
      <div style={{ marginTop: 6, display: "grid", gap: 6 }}>
        {labels.map((lab, i) => (
          <div key={lab} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 14,
                height: 14,
                background: colors[i],
                border: "1px solid #999",
                display: "inline-block",
              }}
            />
            <span>
              {lab} {unitLabel}
            </span>
          </div>
        ))}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              width: 14,
              height: 14,
              background: "#cccccc",
              border: "1px solid #999",
              display: "inline-block",
            }}
          />
          <span>No data</span>
        </div>
      </div>
    </div>
  );
}