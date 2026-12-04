import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

export interface MultiCategoryTrendDatum {
  label: string;
  food: number;
  goods: number;
  money: number;
}

export const MultiCategoryTrendChart: React.FC<{
  data: MultiCategoryTrendDatum[];
  height?: number;
}> = ({ data, height = 240 }) => (
  <div style={{ height }} className="w-full">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="pgFoodFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#126B43" stopOpacity={0.18} />
            <stop offset="95%" stopColor="#126B43" stopOpacity={0.01} />
          </linearGradient>
          <linearGradient id="pgGoodsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#D97706" stopOpacity={0.14} />
            <stop offset="95%" stopColor="#D97706" stopOpacity={0.01} />
          </linearGradient>
          <linearGradient id="pgMoneyFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#285D99" stopOpacity={0.14} />
            <stop offset="95%" stopColor="#285D99" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#64716D' }}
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
          contentStyle={{
            backgroundColor: '#FFFFFF',
            borderColor: '#E5E9E6',
            borderRadius: '10px',
            fontSize: '12px',
            boxShadow: '0 6px 18px rgba(24, 35, 41, 0.08)',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} iconType="circle" />
        <Area
          type="monotone"
          dataKey="food"
          name="Food"
          stroke="#126B43"
          fill="url(#pgFoodFill)"
          strokeWidth={2}
          dot={{ r: 3, fill: '#126B43', strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
        <Area
          type="monotone"
          dataKey="goods"
          name="Goods"
          stroke="#D97706"
          fill="url(#pgGoodsFill)"
          strokeWidth={2}
          dot={{ r: 3, fill: '#D97706', strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
        <Area
          type="monotone"
          dataKey="money"
          name="Money"
          stroke="#285D99"
          fill="url(#pgMoneyFill)"
          strokeWidth={2}
          dot={{ r: 3, fill: '#285D99', strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);

export const DonationTrendsChart: React.FC<{
  data: { label: string; foodServings: number; goodsUnits: number }[];
}> = ({ data }) => (
  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64716D' }} />
        <YAxis tick={{ fontSize: 12, fill: '#64716D' }} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#FFFFFF',
            borderColor: '#E5E9E6',
            borderRadius: '10px',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Area
          type="monotone"
          dataKey="foodServings"
          name="Food Quantities"
          stroke="#126B43"
          fill="#DFF2E3"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="goodsUnits"
          name="Goods Quantities"
          stroke="#D97706"
          fill="#FFF0D2"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);

export const MoneyComparisonChart: React.FC<{
  data: { ngo: string; reported: number; confirmed: number }[];
}> = ({ data }) => (
  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E9E6" />
        <XAxis dataKey="ngo" tick={{ fontSize: 11, fill: '#64716D' }} />
        <YAxis tick={{ fontSize: 12, fill: '#64716D' }} />
        <Tooltip
          formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
          contentStyle={{
            backgroundColor: '#FFFFFF',
            borderColor: '#E5E9E6',
            borderRadius: '10px',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Bar dataKey="reported" name="Donor-Reported (INR)" fill="#94600A" radius={[6, 6, 0, 0]} />
        <Bar dataKey="confirmed" name="NGO-Confirmed (INR)" fill="#285D99" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  </div>
);

const PIE_COLORS = ['#126B43', '#D97706', '#B83D35', '#64716D'];

export const OrganisationStatusChart: React.FC<{
  data: { name: string; value: number }[];
}> = ({ data }) => (
  <div className="h-72 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={52}
          outerRadius={88}
          paddingAngle={3}
        >
          {data.map((_, idx) => (
            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: '#FFFFFF',
            borderColor: '#E5E9E6',
            borderRadius: '10px',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
      </PieChart>
    </ResponsiveContainer>
  </div>
);
