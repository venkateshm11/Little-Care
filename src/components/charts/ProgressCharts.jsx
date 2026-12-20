import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function WaterTrendChart({ days = [] }) {
  const data = days.map((d) => ({
    name: d.label || String(d.dayNum),
    waterMl: d.waterTotalMl,
    date: d.dateIST,
  }));

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#FFE0EA" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9B7B8A' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#9B7B8A' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(220,239,255,0.45)' }}
            contentStyle={{
              borderRadius: '1rem',
              border: '1px solid #C8E4F8',
              fontSize: '12px',
              color: '#684B58',
            }}
            formatter={(value) => [`${value} ml`, 'Water logged']}
          />
          <Bar dataKey="waterMl" fill="#69B8E8" radius={[10, 10, 4, 4]} maxBarSize={32} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MealsTrendChart({ days = [] }) {
  const data = days.map((d) => ({
    name: d.label || String(d.dayNum),
    planned: d.plannedDone,
    total: d.foodCount,
  }));

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#FFE0EA" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9B7B8A' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9B7B8A' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(255,224,234,0.45)' }}
            contentStyle={{
              borderRadius: '1rem',
              border: '1px solid #F4A6C1',
              fontSize: '12px',
              color: '#684B58',
            }}
            formatter={(value, name) => [value, name === 'planned' ? 'Planned meals' : 'Total food logs']}
          />
          <Bar dataKey="total" fill="#F4A6C1" radius={[10, 10, 4, 4]} maxBarSize={24} />
          <Bar dataKey="planned" fill="#EC83A9" radius={[10, 10, 4, 4]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
