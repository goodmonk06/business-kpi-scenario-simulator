'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { SimulationResult } from '@/types';

interface SimulationChartProps {
  result: SimulationResult;
  selectedKpis?: string[];
}

const COLORS = [
  '#3B82F6', // blue
  '#10B981', // green
  '#F59E0B', // yellow
  '#EF4444', // red
  '#8B5CF6', // purple
  '#EC4899', // pink
  '#14B8A6', // teal
  '#F97316', // orange
];

export default function SimulationChart({ result, selectedKpis }: SimulationChartProps) {
  // Transform data for Recharts
  const data = result.timestamps.map((timestamp, index) => {
    const point: any = { timestamp };

    for (const [kpi, values] of Object.entries(result.kpis)) {
      if (!selectedKpis || selectedKpis.includes(kpi)) {
        point[kpi] = values[index];
      }
    }

    return point;
  });

  // Get KPIs to display
  const kpisToDisplay = selectedKpis || Object.keys(result.kpis);

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="timestamp" />
        <YAxis />
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid #ccc',
            borderRadius: '4px',
          }}
          formatter={(value: any) => {
            if (typeof value === 'number') {
              return value.toLocaleString(undefined, {
                maximumFractionDigits: 2,
                minimumFractionDigits: 0,
              });
            }
            return value;
          }}
        />
        <Legend />
        {kpisToDisplay.map((kpi, index) => (
          <Line
            key={kpi}
            type="monotone"
            dataKey={kpi}
            stroke={COLORS[index % COLORS.length]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
