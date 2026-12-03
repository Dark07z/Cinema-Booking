import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCurrency } from '../../../utils/formatters';

const PAYMENT_METHOD_LABELS = {
  vnpay: 'VNPay',
  cash: 'Tiền mặt',
  points: 'Điểm / 0đ',
  momo: 'MoMo',
  zalopay: 'ZaloPay',
};

function BreakdownTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-md bg-admin-canvas border border-admin-border-strong px-3 py-2 text-xs tabular-nums">
      <p className="font-semibold text-admin-ink">{item.name}</p>
      <p className="text-admin-ink-soft mt-0.5">{formatCurrency(item.value)}</p>
    </div>
  );
}

export default function RevenueBreakdownPanel({ revenueBreakdown }) {
  const ticketGross = revenueBreakdown?.ticketGross || 0;
  const fnbGross = revenueBreakdown?.fnbGross || 0;
  const grossTotal = revenueBreakdown?.grossTotal || ticketGross + fnbGross;
  const discountTotal = revenueBreakdown?.discountTotal || 0;
  const netRevenue = revenueBreakdown?.netRevenue || 0;
  const paymentMethods = revenueBreakdown?.paymentMethods || [];

  const ticketShare = grossTotal > 0 ? Math.round((ticketGross / grossTotal) * 1000) / 10 : 0;
  const fnbShare = grossTotal > 0 ? Math.round((fnbGross / grossTotal) * 1000) / 10 : 0;

  const pieData =
    grossTotal > 0
      ? [
          { name: 'Tiền vé', value: ticketGross, color: '#D13239' },
          { name: 'Bắp nước (F&B)', value: fnbGross, color: '#E5A93C' },
        ].filter((d) => d.value > 0)
      : [{ name: 'Chưa có dữ liệu', value: 1, color: '#252d3d' }];

  return (
    <div className="lg:col-span-4 p-5 rounded-lg bg-admin-surface border border-admin-border flex flex-col justify-between gap-4">
      <div>
        <h3 className="font-semibold text-sm sm:text-base text-admin-ink">Cơ cấu doanh thu</h3>
        <p className="text-xs text-admin-ink-muted mt-0.5">Vé, F&amp;B và khấu trừ ưu đãi</p>
      </div>

      <div className="relative h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={74}
              paddingAngle={grossTotal > 0 && pieData.length > 1 ? 3 : 0}
              stroke="none"
            >
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            {grossTotal > 0 && <Tooltip content={<BreakdownTooltip />} />}
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
          <span className="text-[11px] text-admin-ink-muted">Thực thu</span>
          <span className="text-sm font-bold text-admin-ink tabular-nums mt-0.5">
            {formatCurrency(netRevenue)}
          </span>
        </div>
      </div>

      <div className="divide-y divide-admin-border border-t border-admin-border text-xs tabular-nums">
        <div className="py-2.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-admin-ink-soft">
            <span className="w-2.5 h-2.5 rounded-xs bg-admin-accent" />
            <span>Tiền vé (gộp)</span>
          </span>
          <span className="font-medium text-admin-ink">
            {formatCurrency(ticketGross)}{' '}
            <span className="text-admin-ink-muted font-normal">({ticketShare}%)</span>
          </span>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-admin-ink-soft">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E5A93C]" />
            <span>Bắp nước (F&amp;B)</span>
          </span>
          <span className="font-medium text-admin-ink">
            {formatCurrency(fnbGross)}{' '}
            <span className="text-admin-ink-muted font-normal">({fnbShare}%)</span>
          </span>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-2">
          <span className="text-admin-ink-soft">Khấu trừ Voucher / Điểm</span>
          <span className="font-medium text-emerald-400">-{formatCurrency(discountTotal)}</span>
        </div>

        <div className="pt-2.5 flex items-center justify-between gap-2">
          <span className="font-semibold text-admin-ink">Tổng thực thu</span>
          <span className="font-bold text-sm text-admin-ink">{formatCurrency(netRevenue)}</span>
        </div>
      </div>

      {paymentMethods.length > 0 && (
        <div className="pt-3 border-t border-admin-border space-y-2">
          <span className="text-[11px] font-medium text-admin-ink-muted block">Kênh thanh toán</span>
          <div className="flex flex-wrap gap-1.5">
            {paymentMethods.map((pm) => (
              <span
                key={pm.method}
                className="px-2 py-1 rounded bg-admin-elevated border border-admin-border text-[11px] text-admin-ink-soft tabular-nums"
              >
                <strong className="text-admin-ink">
                  {PAYMENT_METHOD_LABELS[pm.method] || pm.method.toUpperCase()}
                </strong>{' '}
                • {pm.count} đơn ({pm.sharePercent}%)
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
