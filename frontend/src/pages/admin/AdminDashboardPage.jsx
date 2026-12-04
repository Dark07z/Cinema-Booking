import { useMemo, useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../../api/admin';
import { formatDate } from '../../utils/formatters';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ExecutiveKpiCards from '../../components/admin/dashboard/ExecutiveKpiCards';
import RevenueTrendChart from '../../components/admin/dashboard/RevenueTrendChart';
import RevenueBreakdownPanel from '../../components/admin/dashboard/RevenueBreakdownPanel';
import TopMoviesAndChains from '../../components/admin/dashboard/TopMoviesAndChains';

const RANGE_PRESETS = [
  { id: 'today', label: 'Hôm nay' },
  { id: '7d', label: '7 ngày qua' },
  { id: '30d', label: '30 ngày qua' },
  { id: 'month', label: 'Tháng này' },
  { id: 'custom', label: 'Tùy chọn' },
];

function getVnDateInput(offsetDays = 0) {
  const vnNowMs = Date.now() + 7 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000;
  return new Date(vnNowMs).toISOString().slice(0, 10);
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState(() => getVnDateInput(-6));
  const [customTo, setCustomTo] = useState(() => getVnDateInput(0));
  const [bioskopId, setBioskopId] = useState('all');

  const isCustomInvalid = range === 'custom' && (!customFrom || !customTo || customFrom > customTo);

  const queryParams = useMemo(() => {
    const params = { range, bioskopId };
    if (range === 'custom') {
      params.from = customFrom;
      params.to = customTo;
    }
    return params;
  }, [range, customFrom, customTo, bioskopId]);

  const {
    data: dashboard,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-dashboard', queryParams],
    queryFn: () => adminApi.getDashboard(queryParams),
    enabled: !isCustomInvalid,
    placeholderData: keepPreviousData,
  });

  const executive = dashboard?.executive;
  const cinemas = useMemo(() => executive?.cinemas || [], [executive?.cinemas]);
  const activeFilters = executive?.filters;

  const selectedCinemaName = useMemo(() => {
    if (bioskopId === 'all') return 'Tất cả cụm rạp';
    return cinemas.find((c) => c._id === bioskopId)?.name || 'Rạp đang chọn';
  }, [bioskopId, cinemas]);

  if (isLoading && !dashboard) {
    return <LoadingSpinner text="Đang tải dữ liệu..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 pb-4 border-b border-admin-border">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-admin-ink tracking-tight">
              Tổng quan doanh thu
            </h1>
            <p className="text-xs sm:text-sm text-admin-ink-muted mt-1 tabular-nums">
              {activeFilters ? (
                <>
                  Kỳ: <strong className="text-admin-ink">{formatDate(activeFilters.from)}</strong> –{' '}
                  <strong className="text-admin-ink">{formatDate(activeFilters.to)}</strong> • So với{' '}
                  {formatDate(activeFilters.prevFrom)} – {formatDate(activeFilters.prevTo)} •{' '}
                  <span className="text-admin-ink-soft font-medium">{selectedCinemaName}</span>
                </>
              ) : (
                'Doanh thu, sản lượng vé và hiệu suất cụm rạp.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Lọc theo cụm rạp"
              value={bioskopId}
              onChange={(e) => setBioskopId(e.target.value)}
              className="px-3 py-2 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong text-xs font-medium text-admin-ink focus:outline-none focus:border-admin-accent transition-colors"
            >
              <option value="all">Tất cả cụm rạp</option>
              {cinemas.map((cinema) => (
                <option key={cinema._id} value={cinema._id}>
                  {cinema.name}
                  {cinema.isActive === false ? ' (Ngưng hoạt động)' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching || isCustomInvalid}
              className="px-3 py-2 rounded-md bg-admin-elevated border border-admin-border hover:border-admin-border-strong disabled:opacity-50 text-xs font-medium text-admin-ink inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Đang tải...' : 'Làm mới'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-md bg-admin-surface border border-admin-border">
            {RANGE_PRESETS.map((preset) => {
              const isActive = range === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setRange(preset.id)}
                  className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-admin-accent text-white'
                      : 'text-admin-ink-soft hover:text-admin-ink hover:bg-admin-elevated'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {range === 'custom' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                aria-label="Từ ngày"
                value={customFrom}
                max={customTo || undefined}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink tabular-nums focus:outline-none focus:border-admin-accent"
              />
              <span className="text-admin-ink-muted">đến</span>
              <input
                type="date"
                aria-label="Đến ngày"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-md bg-admin-elevated border border-admin-border text-xs text-admin-ink tabular-nums focus:outline-none focus:border-admin-accent"
              />
            </div>
          )}
        </div>

        {isCustomInvalid && (
          <div className="p-3 rounded-md bg-admin-accent/15 border border-admin-accent/40 text-xs text-admin-accent-ink">
            Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.
          </div>
        )}
      </div>

      {isError && (
        <div className="p-4 rounded-md bg-admin-accent/10 border border-admin-accent/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-admin-ink">Không thể tải dữ liệu tổng quan</h3>
            <p className="text-xs text-admin-ink-soft mt-0.5">
              {error?.response?.data?.message || 'Kết nối máy chủ gặp sự cố.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-admin-accent hover:bg-admin-accent-hover text-white self-start sm:self-auto"
          >
            Thử lại
          </button>
        </div>
      )}

      {executive && (
        <div className={`space-y-5 transition-opacity ${isFetching ? 'opacity-80' : 'opacity-100'}`}>
          <ExecutiveKpiCards kpis={executive.kpis} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <RevenueTrendChart
              dailySeries={executive.dailySeries}
              granularity={activeFilters?.granularity || 'day'}
            />
            <RevenueBreakdownPanel revenueBreakdown={executive.revenueBreakdown} />
          </div>

          <TopMoviesAndChains
            topMovies={executive.topMovies}
            revenueByCinema={executive.revenueByCinema}
            revenueByFormat={executive.revenueByFormat}
            selectedBioskopId={bioskopId}
          />
        </div>
      )}
    </div>
  );
}
