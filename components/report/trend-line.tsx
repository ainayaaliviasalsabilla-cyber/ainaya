'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatDate } from '@/lib/format';

export interface TrendPoint {
  tanggal: string;
  volume: number;
}

interface TrendLineProps {
  data: TrendPoint[];
}

export function TrendLine({ data }: TrendLineProps) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
        <XAxis dataKey="tanggal" tickFormatter={(v) => formatDate(String(v))} />
        <YAxis allowDecimals={false} allowDataOverflow />
        <Tooltip />
        <Line
          type="monotone"
          dataKey="volume"
          stroke="#8884d8"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 8 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
