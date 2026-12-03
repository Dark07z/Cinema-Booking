import { useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency } from '../../../utils/formatters';

function CustomTrendTooltip({ active, payload, metric }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-md bg-admin-canvas border border-admin-border-strong px-3 py-2 text-xs space-y-1.5 min-w-[190px]">
      <div className="font-semibold text-admin-ink border-b border-admin-border pb-1 tabular-nums">
        {row.key?.includes('-') ? `Ngày ${row.label} (${row.key})` : `Khung giờ ${row.label}`}
      </div>
      {metric === 'revenue' ? (
        <div className="space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-admin-ink-soft">Thực thu:</span>
            <span className="font-semibold text-admin-ink">{formatCurrency(row.revenue)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-admin-ink-muted">Tiền vé:</span>
            <span className="text-admin-ink-soft">{formatCurrency(row.ticketRevenue)}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-admin-ink-muted">F&amp;B:</span>
            <span className="text-admin-ink-soft">{formatCurrency(row.fnbRevenue)}</span>
          </div>
          {row.discount > 0 && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-admin-ink-muted">Ưu đãi:</span>
              <span className="text-emerald-400">-{formatCurrency(row.discount)}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-1 tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-admin-ink-soft">Vé đã bán:</span>
            <span className="font-semibold text-admin-ink">{row.tickets} vé</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-admin-ink-muted">Số đơn:</span>
            <span className="text-admin-ink-soft">{row.orders} đơn</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-admin-ink-muted">Thực thu:</span>
            <span className="text-admin-ink-soft">{formatCurrency(row.revenue)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function formatCompactMoney(val) {
  if (!val) return '0';
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 1)}tr`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
  return String(val);
}

export default function RevenueTrendChart({ dailySeries = [], granularity = 'day' }) {
  const [metric, setMetric] = useState('revenue');

  const hasData = dailySeries.some((item) =>
    metric === 'revenue' ? item.revenue > 0 || item.fnbRevenue > 0 : item.tickets > 0
  );

  return (
    <div className="lg:col-span-8 p-5 rounded-lg bg-admin-surface border border-admin-border flex flex-col justify-between gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-sm sm:text-base text-admin-ink">
            {metric === 'revenue' ? 'Xu hướng doanh thu' : 'Sản lượng vé bán'}
          </h3>
          <p className="text-xs text-admin-ink-muted mt-0.5">
            {granularity === 'hour' ? 'Theo từng giờ (GMT+7)' : 'Theo từng ngày (GMT+7)'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-md bg-admin-canvas border border-admin-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMetric('revenue')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              metric === 'revenue'
                ? 'bg-admin-accent text-white'
                : 'text-admin-ink-soft hover:text-admin-ink'
            }`}
          >
            Doanh thu
          </button>
          <button
            type="button"
            onClick={() => setMetric('tickets')}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
              metric === 'tickets'
                ? 'bg-admin-accent text-white'
                : 'text-admin-ink-soft hover:text-admin-ink'
            }`}
          >
            Vé bán
          </button>
        </div>
      </div>

      {!hasData ? (
        <div className="h-72 flex items-center justify-center text-center border border-dashed border-admin-border rounded-md bg-admin-sidebar px-4">
          <p className="text-xs text-admin-ink-muted">
            Chưa có giao dịch xác nhận trong khoảng thời gian đã chọn.
          </p>
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {metric === 'revenue' ? (
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252d3d" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#8b9bb0"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#252d3d' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#8b9bb0"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatCompactMoney}
                  width={48}
                />
                <Tooltip content={<CustomTrendTooltip metric="revenue" />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Thực thu"
                  stroke="#D13239"
                  strokeWidth={2}
                  fill="#D13239"
                  fillOpacity={0.14}
                />
                <Area
                  type="monotone"
                  dataKey="fnbRevenue"
                  name="F&B"
                  stroke="#E5A93C"
                  strokeWidth={1.75}
                  fill="#E5A93C"
                  fillOpacity={0.08}
                />
              </AreaChart>
            ) : (
              <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252d3d" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="#8b9bb0"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#252d3d' }}
                  minTickGap={16}
                />
                <YAxis
                  stroke="#8b9bb0"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  width={36}
                />
                <Tooltip content={<CustomTrendTooltip metric="tickets" />} />
                <Bar
                  dataKey="tickets"
                  name="Vé bán"
                  fill="#D13239"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-admin-border text-[11px] text-admin-ink-muted">
        <div className="flex items-center gap-4">
          {metric === 'revenue' ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-admin-ink-soft">
                <span className="w-2.5 h-2.5 rounded-xs bg-admin-accent" />
                Thực thu
              </span>
              <span className="inline-flex items-center gap-1.5 text-admin-ink-soft">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E5A93C]" />
                Bắp nước (F&amp;B)
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-admin-ink-soft">
              <span className="w-2.5 h-2.5 rounded-xs bg-admin-accent" />
              Vé đã xác nhận
            </span>
          )}
        </div>
        <span>Tính trên các đơn thanh toán thành công</span>
      </div>
    </div>
  );
}
