import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip } from "recharts";

export default function ImdScatter({ data, selectedId, onSelect, unitLabel }) {
  return (
    <div style={{ height: 270 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
          <XAxis type="number" dataKey="imd_score" name="IMD score" />
          <YAxis type="number" dataKey="value" name="Pollution" />
          <Tooltip
            labelFormatter={(_, payload) => payload?.[0]?.payload?.borough ?? ""}
            formatter={(value, name) => {
              if (name === "value") return [`${Number(value).toFixed(2)} ${unitLabel}`, "Value"];
              return [value, name];
            }}
          />
          <Scatter
            data={data}
            onClick={(pt) => {
              const code = pt?.payload?.gss_code;
              if (code) onSelect(code);
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>

      <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>
        Scatter plot is shown as contextual evidence (IMD vs pollution). The main focus remains spatial
        variation on the choropleth.
      </div>

      {selectedId && (
        <div style={{ fontSize: 12, opacity: 0.75, marginTop: 4 }}>
          Current selection: <b>{selectedId}</b>
        </div>
      )}
    </div>
  );
}