import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";

export default function SummaryChart({ data, selectedId, onSelect, unitLabel }) {
  return (
    <div style={{ height: 270 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ left: 8, right: 8, top: 8, bottom: 8 }}
        >
          <XAxis type="number" />
          <YAxis type="category" dataKey="name" width={140} />
          <Tooltip
            formatter={(value) => [`${Number(value).toFixed(2)} ${unitLabel}`, "Value"]}
          />
          <Bar
            dataKey="value"
            onClick={(barData) => {
              const id = barData?.payload?.id;
              if (id) onSelect(id);
            }}
          />
        </BarChart>
      </ResponsiveContainer>

      <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>
        Click a bar to select the corresponding borough on the map.
      </div>

      {selectedId && (
        <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
          Current selection: <b>{selectedId}</b>
        </div>
      )}
    </div>
  );
}