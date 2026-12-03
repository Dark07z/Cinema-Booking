import { useState } from 'react';
import AgeBadge from '../../common/AgeBadge';
import { formatCurrency } from '../../../utils/formatters';

export default function TopMoviesAndChains({
  topMovies = [],
  revenueByCinema = [],
  revenueByFormat = [],
  selectedBioskopId = 'all',
}) {
  const [distributionTab, setDistributionTab] = useState('cinema');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 p-5 rounded-lg bg-admin-surface border border-admin-border space-y-4">
        <div>
          <h3 className="font-semibold text-sm sm:text-base text-admin-ink">Top 5 phim doanh thu cao</h3>
          <p className="text-xs text-admin-ink-muted mt-0.5">Theo doanh thu và tỷ lệ lấp đầy trong kỳ</p>
        </div>

        {topMovies.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-admin-border rounded-md bg-admin-sidebar">
            <p className="text-xs text-admin-ink-muted">Chưa có dữ liệu vé trong bộ lọc hiện tại.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-admin-ink-soft">
              <thead>
                <tr className="border-b border-admin-border text-admin-ink-muted text-[11px] font-medium">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 px-3">Phim</th>
                  <th className="py-2.5 px-3 text-right">Suất</th>
                  <th className="py-2.5 px-3 text-right">Vé bán</th>
                  <th className="py-2.5 px-3 min-w-[110px]">Lấp đầy</th>
                  <th className="py-2.5 pl-3 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border tabular-nums">
                {topMovies.map((movie, idx) => (
                  <tr key={movie.movieId || idx} className="hover:bg-admin-elevated/50 transition-colors">
                    <td className="py-3 pr-3 font-semibold text-admin-ink-muted">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        {movie.poster ? (
                          <img
                            src={movie.poster}
                            alt={movie.title}
                            className="w-8 h-11 object-cover object-top rounded bg-admin-sidebar border border-admin-border shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-11 rounded bg-admin-sidebar border border-admin-border shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="font-semibold text-admin-ink text-xs sm:text-sm block truncate max-w-[190px]">
                            {movie.title}
                          </span>
                          <div className="flex items-center gap-2 mt-1">
                            <AgeBadge rating={movie.ageRating || 'P'} />
                            <span className="text-[11px] text-admin-ink-muted truncate max-w-[130px]">
                              {Array.isArray(movie.genre) ? movie.genre.slice(0, 2).join(', ') : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right text-admin-ink-soft">
                      {movie.showtimesCount || 0}
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-admin-ink">
                      {(movie.ticketsSold || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded bg-admin-elevated overflow-hidden">
                          <div
                            className="h-full rounded bg-admin-accent"
                            style={{ width: `${Math.min(100, movie.occupancyRate || 0)}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-admin-ink w-10 text-right">
                          {movie.occupancyRate ?? 0}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pl-3 text-right font-semibold text-admin-ink">
                      {formatCurrency(movie.revenue || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="lg:col-span-5 p-5 rounded-lg bg-admin-surface border border-admin-border space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-semibold text-sm sm:text-base text-admin-ink">
              {distributionTab === 'cinema' ? 'Doanh thu theo cụm rạp' : 'Doanh thu theo định dạng'}
            </h3>

            <div className="inline-flex items-center p-1 rounded-md bg-admin-canvas border border-admin-border self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setDistributionTab('cinema')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  distributionTab === 'cinema'
                    ? 'bg-admin-accent text-white'
                    : 'text-admin-ink-soft hover:text-admin-ink'
                }`}
              >
                Cụm rạp
              </button>
              <button
                type="button"
                onClick={() => setDistributionTab('format')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  distributionTab === 'format'
                    ? 'bg-admin-accent text-white'
                    : 'text-admin-ink-soft hover:text-admin-ink'
                }`}
              >
                Định dạng
              </button>
            </div>
          </div>

          {distributionTab === 'cinema' ? (
            revenueByCinema.length === 0 ? (
              <div className="py-12 text-center border border-dashed border-admin-border rounded-md bg-admin-sidebar">
                <p className="text-xs text-admin-ink-muted">Chưa có dữ liệu doanh thu theo rạp.</p>
              </div>
            ) : (
              <div className="divide-y divide-admin-border border-t border-admin-border tabular-nums">
                {revenueByCinema.map((cinema) => {
                  const isSelected =
                    selectedBioskopId !== 'all' &&
                    String(cinema.bioskopId) === String(selectedBioskopId);

                  return (
                    <div
                      key={cinema.bioskopId || cinema.name}
                      className={`py-3 space-y-2 ${
                        isSelected ? 'bg-admin-elevated -mx-2 px-2 rounded' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-admin-ink truncate">{cinema.name}</span>
                          {isSelected && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-admin-accent/20 text-admin-accent-ink border border-admin-accent/40 shrink-0">
                              Đang lọc
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-admin-ink shrink-0">
                          {formatCurrency(cinema.revenue)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 rounded bg-admin-elevated overflow-hidden">
                          <div
                            className="h-full rounded bg-admin-accent"
                            style={{ width: `${Math.min(100, cinema.sharePercent || 0)}%` }}
                          />
                        </div>
                        <span className="text-[11px] text-admin-ink-muted shrink-0">
                          {cinema.ticketsSold} vé • {cinema.sharePercent}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : revenueByFormat.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-admin-border rounded-md bg-admin-sidebar">
              <p className="text-xs text-admin-ink-muted">Chưa có dữ liệu theo định dạng.</p>
            </div>
          ) : (
            <div className="divide-y divide-admin-border border-t border-admin-border tabular-nums">
              {revenueByFormat.map((fmt) => (
                <div key={fmt.format} className="py-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-admin-elevated border border-admin-border text-admin-ink">
                        {fmt.format}
                      </span>
                      <span className="text-admin-ink-muted">{fmt.ordersCount} đơn</span>
                    </span>
                    <span className="font-semibold text-admin-ink">{formatCurrency(fmt.revenue)}</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1.5 rounded bg-admin-elevated overflow-hidden">
                      <div
                        className="h-full rounded bg-[#E5A93C]"
                        style={{ width: `${Math.min(100, fmt.sharePercent || 0)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-admin-ink-muted shrink-0">
                      {fmt.ticketsSold} vé • {fmt.sharePercent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <p className="text-[11px] text-admin-ink-muted pt-2 border-t border-admin-border">
          {distributionTab === 'cinema'
            ? 'Tỷ trọng toàn chuỗi trong cùng kỳ báo cáo.'
            : 'Tính theo định dạng suất chiếu của các vé đã xác nhận.'}
        </p>
      </div>
    </div>
  );
}
