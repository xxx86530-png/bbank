import { PieChart, Pie, Cell, ResponsiveContainer, Legend } from "recharts";
import type { WeakArea } from "@shared/schema";

interface WeakAreasChartProps {
  data: WeakArea[];
}

const COLORS = {
  "문법": "#D32F2F", // error-500
  "비문학": "#F57C00", // warning-500
  "문학": "#1976D2", // primary-500
};

export function WeakAreasChart({ data }: WeakAreasChartProps) {
  const chartData = data.map(area => ({
    name: area.category,
    value: area.percentage,
    fill: COLORS[area.category as keyof typeof COLORS] || "#9E9E9E"
  }));

  if (chartData.length === 0) {
    return (
      <div className="h-40 flex items-center justify-center text-gray-500">
        <p>분석할 데이터가 없습니다</p>
      </div>
    );
  }

  return (
    <div className="h-40">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={30}
            outerRadius={60}
            paddingAngle={2}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
