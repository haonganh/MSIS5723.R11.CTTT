import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDateShort, formatVnd } from '@/lib/format';

export interface DailyRevenuePoint {
  date: string;
  revenueVnd: number;
  revenueThousands: number;
  isToday: boolean;
}

export function RevenueChart({ data }: { data: DailyRevenuePoint[] }) {
  const chartData = data.map((d) => ({
    ...d,
    label: formatDateShort(d.date),
  }));

  const maxThousands = Math.max(100, ...chartData.map((d) => d.revenueThousands));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 28, right: 8, left: 8, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="#E8EEEA" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#5C706A', fontSize: 12 }}
          />
          <YAxis hide domain={[0, Math.ceil(maxThousands * 1.18)]} />
          <Tooltip
            cursor={{ fill: 'rgba(0, 105, 78, 0.06)' }}
            formatter={(value: number) => [formatVnd(value * 1000), 'Paid revenue']}
            contentStyle={{
              borderRadius: '10px',
              border: '1px solid #DCE4DF',
              fontSize: '13px',
            }}
          />
          <Bar dataKey="revenueThousands" radius={[8, 8, 2, 2]} maxBarSize={76} isAnimationActive={false}>
            {chartData.map((entry) => (
              <Cell
                key={entry.date}
                fill={entry.isToday ? '#B5EC51' : '#00694E'}
              />
            ))}
            <LabelList
              dataKey="revenueThousands"
              position="top"
              fill="#142E29"
              fontSize={12}
              fontWeight={700}
              formatter={(val: number) => `${val}`}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
