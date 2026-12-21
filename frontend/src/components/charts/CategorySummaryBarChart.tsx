import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../../context/LanguageContext';

export interface CategorySummaryDatum {
  name: string;
  count: number;
  color: string;
  subtitle?: string;
}

export const CategorySummaryBarChart: React.FC<{
  data: CategorySummaryDatum[];
  height?: number;
}> = ({ data, height = 210 }) => {
  const { tr } = useLanguage();
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={36}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: '#182329', fontWeight: 500 }}
            axisLine={{ stroke: '#E5E9E6' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64716D' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(18, 107, 67, 0.05)' }}
            contentStyle={{
              borderRadius: 10,
              border: '1px solid #E5E9E6',
              fontSize: 12,
              boxShadow: '0 6px 18px rgba(24, 35, 41, 0.08)',
            }}
            formatter={(value: number | string) => [
              `${value} ${tr('records', 'பதிவுகள்')}`,
              tr('Total', 'மொத்தம்'),
            ]}
          />
          <Bar dataKey="count" name={tr('Records', 'பதிவுகள்')} radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
