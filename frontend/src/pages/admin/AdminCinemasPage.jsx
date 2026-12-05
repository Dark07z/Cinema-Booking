import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cinemaApi } from '../../api/cinemas';
import { getRowRangeLabel, STUDIO_STATUS_META } from '../../constants/admin';
import AdminPageHeader from '../../components/admin/common/AdminPageHeader';
import StudioSeatMapModal from '../../components/admin/cinemas/StudioSeatMapModal';
import CinemaFormModal from '../../components/admin/cinemas/CinemaFormModal';
import StudioFormModal from '../../components/admin/cinemas/StudioFormModal';
import LocationFormModal from '../../components/admin/cinemas/LocationFormModal';
import {
  Building2,
  Clock,
  Grid3X3,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Tv,
} from 'lucide-react';
import toast from 'react-hot-toast';

const EMPTY_CINEMA_FORM = {
  name: '',
  address: '',
  locationId: '',
  hotline: '',
  operatingHours: '08:00 - 23:00',
  isActive: true,
};

const EMPTY_STUDIO_FORM = {
  name: '',
  studioCode: '',
  bioskopId: '',
  screenType: '2D',
  rows: 10,
  seatsPerRow: 10,
  status: 'active',
};

export default function AdminCinemasPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('cinemas');
  const [studioSearch, setStudioSearch] = useState('');
  const [studioCinemaFilter, setStudioCinemaFilter] = useState('');
  const [studioStatusFilter, setStudioStatusFilter] = useState('');

  const [cinemaModalOpen, setCinemaModalOpen] = useState(false);
  const [editingCinemaId, setEditingCinemaId] = useState(null);
  const [cinemaForm, setCinemaForm] = useState(EMPTY_CINEMA_FORM);
  const [savingCinema, setSavingCinema] = useState(false);

  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [editingStudioId, setEditingStudioId] = useState(null);
  const [studioForm, setStudioForm] = useState(EMPTY_STUDIO_FORM);
  const [savingStudio, setSavingStudio] = useState(false);

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [editingLocationId, setEditingLocationId] = useState(null);
  const [locationForm, setLocationForm] = useState({ city: '' });
  const [savingLocation, setSavingLocation] = useState(false);

  const [seatMapStudio, setSeatMapStudio] = useState(null);

  const { data: cinemas = [] } = useQuery({
    queryKey: ['admin-cinemas'],
    queryFn: () => cinemaApi.getCinemas(true),
  });

  const { data: studios = [] } = useQuery({
    queryKey: ['admin-studios'],
    queryFn: () => cinemaApi.getStudios(),
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['admin-locations'],
    queryFn: cinemaApi.getLocations,
  });

  const filteredStudios = useMemo(() => {
    const q = studioSearch.trim().toLowerCase();
    return studios.filter((st) => {
      if (studioCinemaFilter && String(st.bioskopId?._id || st.bioskopId) !== studioCinemaFilter) {
        return false;
      }
      if (studioStatusFilter && st.status !== studioStatusFilter) {
        return false;
      }
      if (q) {
        const match =
          st.name?.toLowerCase().includes(q) ||
          st.studioCode?.toLowerCase().includes(q) ||
          st.bioskopId?.name?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [studios, studioCinemaFilter, studioStatusFilter, studioSearch]);

  const invalidateCinemaTree = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-cinemas'] });
    queryClient.invalidateQueries({ queryKey: ['admin-studios'] });
    queryClient.invalidateQueries({ queryKey: ['admin-locations'] });
  };

  // Location handlers
  const handleSaveLocation = async (e) => {
    e.preventDefault();
    setSavingLocation(true);
    try {
      if (editingLocationId) {
        await cinemaApi.updateLocation(editingLocationId, locationForm);
        toast.success('Cập nhật địa điểm thành công!');
      } else {
        await cinemaApi.createLocation(locationForm);
        toast.success('Thêm địa điểm thành công!');
      }
      invalidateCinemaTree();
      setLocationModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu địa điểm.');
    } finally {
      setSavingLocation(false);
    }
  };

  const handleDeleteLocation = async (loc) => {
    if (!window.confirm(`Xóa địa điểm "${loc.city}"?`)) return;
    try {
      await cinemaApi.deleteLocation(loc._id);
      toast.success('Đã xóa địa điểm thành công.');
      invalidateCinemaTree();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa địa điểm.');
    }
  };

  // Cinema handlers
  const handleSaveCinema = async (e) => {
    e.preventDefault();
    setSavingCinema(true);
    try {
      if (editingCinemaId) {
        await cinemaApi.updateCinema(editingCinemaId, cinemaForm);
        toast.success('Cập nhật thông tin rạp thành công!');
      } else {
        await cinemaApi.createCinema(cinemaForm);
        toast.success('Thêm rạp chiếu phim thành công!');
      }
      invalidateCinemaTree();
      setCinemaModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu thông tin rạp.');
    } finally {
      setSavingCinema(false);
    }
  };

  const handleToggleCinemaActive = async (cinema) => {
    const nextActive = !cinema.isActive;
    try {
      await cinemaApi.updateCinema(cinema._id, { isActive: nextActive });
      toast.success(
        nextActive ? `Đã kích hoạt lại rạp "${cinema.name}"` : `Đã tạm ngưng hoạt động rạp "${cinema.name}"`
      );
      queryClient.invalidateQueries({ queryKey: ['admin-cinemas'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể đổi trạng thái rạp.');
    }
  };

  const handleDeleteCinema = async (id, name) => {
    if (!window.confirm(`Xóa rạp "${name}"?`)) return;
    try {
      await cinemaApi.deleteCinema(id);
      toast.success('Đã xóa rạp thành công.');
      invalidateCinemaTree();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa rạp.');
    }
  };

  // Studio & Seat handlers
  const handleSaveStudio = async (e) => {
    e.preventDefault();
    setSavingStudio(true);
    try {
      const payload = {
        ...studioForm,
        rows: Number(studioForm.rows),
        seatsPerRow: Number(studioForm.seatsPerRow),
        totalSeats: Number(studioForm.rows) * Number(studioForm.seatsPerRow),
      };
      if (editingStudioId) {
        await cinemaApi.updateStudio(editingStudioId, payload);
        toast.success('Cập nhật phòng chiếu thành công!');
      } else {
        await cinemaApi.createStudio(payload);
        toast.success('Thêm phòng chiếu thành công!');
      }
      invalidateCinemaTree();
      setStudioModalOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu phòng chiếu.');
    } finally {
      setSavingStudio(false);
    }
  };

  const handleGenerateSeats = async (studio, layoutType = 'with_couple') => {
    if (
      studio.generatedSeatsCount > 0 &&
      !window.confirm(
        `Phòng "${studio.name}" đã có ${studio.generatedSeatsCount} ghế. Ghi đè sơ đồ ghế mới (${studio.rows} hàng × ${studio.seatsPerRow} ghế/hàng)?`
      )
    ) {
      return;
    }

    try {
      const res = await cinemaApi.generateSeats(studio._id, layoutType, true);
      toast.success(res.message || `Đã khởi tạo ghế cho "${studio.name}" thành công!`);
      queryClient.invalidateQueries({ queryKey: ['admin-studios'] });
      queryClient.invalidateQueries({ queryKey: ['admin-studio-seats', studio._id] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lỗi khi khởi tạo ghế.');
    }
  };

  const handleClearSeats = async (studioId, studioName) => {
    if (!window.confirm(`Bạn có chắc muốn xóa toàn bộ ghế của phòng "${studioName}" để tạo lại sơ đồ khác?`)) return;
    try {
      const res = await cinemaApi.deleteAllSeatsByStudio(studioId);
      toast.success(res.message || `Đã xóa ghế của "${studioName}".`);
      queryClient.invalidateQueries({ queryKey: ['admin-studios'] });
      queryClient.invalidateQueries({ queryKey: ['admin-studio-seats', studioId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa ghế.');
    }
  };

  const handleDeleteStudio = async (id, name) => {
    if (!window.confirm(`Xóa phòng chiếu "${name}"?`)) return;
    try {
      await cinemaApi.deleteStudio(id);
      toast.success('Đã xóa phòng chiếu.');
      invalidateCinemaTree();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa phòng chiếu.');
    }
  };

  const actionButtonByTab = {
    cinemas: (
      <button
        onClick={() => {
          setEditingCinemaId(null);
          setCinemaForm(EMPTY_CINEMA_FORM);
          setCinemaModalOpen(true);
        }}
        className="px-4 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white shadow-lg transition-all flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Thêm Rạp Mới</span>
      </button>
    ),
    studios: (
      <button
        onClick={() => {
          setEditingStudioId(null);
          setStudioForm(EMPTY_STUDIO_FORM);
          setStudioModalOpen(true);
        }}
        className="px-4 py-2.5 rounded-xl font-bold text-xs bg-purple-600 hover:bg-purple-500 text-white shadow-lg transition-all flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Thêm Phòng Chiếu</span>
      </button>
    ),
    locations: (
      <button
        onClick={() => {
          setEditingLocationId(null);
          setLocationForm({ city: '' });
          setLocationModalOpen(true);
        }}
        className="px-4 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg transition-all flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        <span>Thêm Địa Điểm</span>
      </button>
    ),
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Quản Lý Cụm Rạp & Sơ Đồ Phòng Chiếu"
        subtitle="Thiết lập cụm rạp, phòng chiếu 2D/3D/IMAX, khởi tạo sơ đồ ghế linh hoạt và bảo trì từng ghế."
        actions={actionButtonByTab[activeTab]}
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        {[
          { id: 'cinemas', label: `Cụm Rạp Chiếu (${cinemas.length})`, icon: Building2, activeCls: 'bg-rose-600' },
          { id: 'studios', label: `Phòng Chiếu & Tạo Ghế (${studios.length})`, icon: Tv, activeCls: 'bg-purple-600' },
          { id: 'locations', label: `Địa Điểm / Tỉnh Thành (${locations.length})`, icon: MapPin, activeCls: 'bg-emerald-600' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                isActive ? `${tab.activeCls} text-white shadow` : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CINEMAS */}
      {activeTab === 'cinemas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cinemas.map((cinema) => {
            const isCinemaActive = cinema.isActive !== false;
            return (
              <div
                key={cinema._id}
                className={`p-5 rounded-2xl bg-[#121826] border space-y-3 ${
                  isCinemaActive ? 'border-slate-800' : 'border-amber-500/30 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-white text-base">{cinema.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{cinema.address}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleToggleCinemaActive(cinema)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isCinemaActive ? 'text-emerald-400 hover:bg-slate-800' : 'text-amber-400 hover:bg-slate-800'
                      }`}
                      title={isCinemaActive ? 'Tạm ngưng hoạt động rạp' : 'Kích hoạt lại rạp'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingCinemaId(cinema._id);
                        setCinemaForm({
                          name: cinema.name || '',
                          address: cinema.address || '',
                          locationId: cinema.locationId?._id || cinema.locationId || '',
                          hotline: cinema.hotline || '',
                          operatingHours: cinema.operatingHours || '08:00 - 23:00',
                          isActive: cinema.isActive !== false,
                        });
                        setCinemaModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors"
                      title="Sửa thông tin rạp"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCinema(cinema._id, cinema.name)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                      title="Xóa rạp"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    {cinema.operatingHours || '08:00 - 23:00'}
                  </span>
                  {cinema.hotline && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      {cinema.hotline}
                    </span>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
                  <span>
                    Khu vực: <strong className="text-slate-200">{cinema.locationId?.city || 'N/A'}</strong> •{' '}
                    <strong className="text-white">
                      {studios.filter((st) => String(st.bioskopId?._id || st.bioskopId) === String(cinema._id)).length}
                      </strong> phòng
                  </span>
                  <span className={isCinemaActive ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                    {isCinemaActive ? 'Đang hoạt động' : 'Tạm ngưng'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: STUDIOS & SEATS */}
      {activeTab === 'studios' && (
        <div className="space-y-4">
          <div className="bg-[#121826] border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studioSearch}
                onChange={(e) => setStudioSearch(e.target.value)}
                placeholder="Tìm tên phòng, mã phòng (STD-...)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-purple-500"
              />
            </div>

            <select
              value={studioCinemaFilter}
              onChange={(e) => setStudioCinemaFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Tất cả cụm rạp --</option>
              {cinemas.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={studioStatusFilter}
              onChange={(e) => setStudioStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#172033] border border-slate-700 text-xs text-white focus:outline-none focus:border-purple-500"
            >
              <option value="">-- Tất cả trạng thái phòng --</option>
              <option value="active">Hoạt động (Active)</option>
              <option value="maintenance">Bảo trì (Maintenance)</option>
              <option value="inactive">Ngừng hoạt động (Inactive)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudios.map((studio) => {
              const statusMeta = STUDIO_STATUS_META[studio.status] || STUDIO_STATUS_META.active;
              const expectedSeats = (studio.rows || 10) * (studio.seatsPerRow || 10);

              return (
                <div key={studio._id} className="p-5 rounded-2xl bg-[#121826] border border-slate-800 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-purple-400 font-bold">{studio.studioCode}</span>
                        <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${statusMeta.badge}`}>
                          {statusMeta.label}
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-base mt-0.5">{studio.name}</h4>
                      <p className="text-xs text-slate-400">
                        {studio.bioskopId?.name || 'Rạp chiếu'}
                        {studio.bioskopId?.isActive === false && ' (Rạp tạm ngưng)'}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950/40 text-purple-300 border border-purple-500/30 shrink-0">
                      {studio.screenType}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs text-slate-300 py-2 border-y border-slate-800">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Sức chứa</span>
                      <span className="font-extrabold text-white">{studio.totalSeats}</span>
                      {studio.maintenanceSeatsCount > 0 && (
                        <span className="text-[9px] text-amber-400 block">({studio.maintenanceSeatsCount} bảo trì)</span>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Số hàng</span>
                      <span className="font-extrabold text-white">
                        {studio.rows} ({getRowRangeLabel(studio.rows)})
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Ghế/hàng</span>
                      <span className="font-extrabold text-white">{studio.seatsPerRow}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400 font-semibold">Khởi tạo sơ đồ ({expectedSeats} chỗ):</span>
                      <span className={studio.generatedSeatsCount > 0 ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
                        {studio.generatedSeatsCount > 0 ? `Đã tạo ${studio.generatedSeatsCount} ghế` : 'Chưa khởi tạo ghế'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleGenerateSeats(studio, 'with_couple')}
                        className="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold bg-pink-500/15 hover:bg-pink-500 text-pink-300 hover:text-white border border-pink-500/30 transition-all flex items-center justify-center gap-1"
                        title="Hàng cuối là ghế đôi + các hàng VIP & Thường"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>+ Ghế Đôi</span>
                      </button>

                      <button
                        onClick={() => handleGenerateSeats(studio, 'all_single')}
                        className="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-bold bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/30 transition-all flex items-center justify-center gap-1"
                        title="Toàn bộ phòng sử dụng ghế đơn (VIP + Thường)"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Toàn Ghế Đơn</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setSeatMapStudio(studio)}
                          className="text-sky-400 hover:text-sky-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          title="Xem sơ đồ ghế & bật tắt bảo trì từng ghế"
                        >
                          <Grid3X3 className="w-3.5 h-3.5" />
                          <span>Sơ đồ &amp; Bảo trì</span>
                        </button>

                        {studio.generatedSeatsCount > 0 && (
                          <button
                            onClick={() => handleClearSeats(studio._id, studio.name)}
                            className="text-slate-400 hover:text-rose-400 text-[11px] flex items-center gap-1 transition-colors"
                            title="Xóa toàn bộ ghế hiện tại của phòng này"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Xóa ghế</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingStudioId(studio._id);
                            setStudioForm({
                              name: studio.name || '',
                              studioCode: studio.studioCode || '',
                              bioskopId: studio.bioskopId?._id || studio.bioskopId || '',
                              screenType: studio.screenType || '2D',
                              rows: studio.rows || 10,
                              seatsPerRow: studio.seatsPerRow || 10,
                              status: studio.status || 'active',
                            });
                            setStudioModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors"
                          title="Sửa thông tin phòng chiếu"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteStudio(studio._id, studio.name)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          title="Xóa phòng chiếu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: LOCATIONS */}
      {activeTab === 'locations' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {locations.map((loc) => (
            <div
              key={loc._id}
              className="p-4 rounded-2xl bg-[#121826] border border-slate-800 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <span className="font-bold text-white text-sm block truncate">{loc.city}</span>
                  <span className="text-[11px] text-slate-400">
                    {cinemas.filter((c) => String(c.locationId?._id || c.locationId) === String(loc._id)).length} rạp chiếu
                    </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => {
                    setEditingLocationId(loc._id);
                    setLocationForm({ city: loc.city || '' });
                    setLocationModalOpen(true);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors"
                  title="Sửa tên thành phố"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteLocation(loc)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                  title="Xóa thành phố"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <LocationFormModal
        isOpen={locationModalOpen}
        isEditing={Boolean(editingLocationId)}
        form={locationForm}
        onChange={setLocationForm}
        submitting={savingLocation}
        onClose={() => setLocationModalOpen(false)}
        onSubmit={handleSaveLocation}
      />

      <CinemaFormModal
        isOpen={cinemaModalOpen}
        isEditing={Boolean(editingCinemaId)}
        form={cinemaForm}
        onChange={setCinemaForm}
        locations={locations}
        submitting={savingCinema}
        onClose={() => setCinemaModalOpen(false)}
        onSubmit={handleSaveCinema}
      />

      <StudioFormModal
        isOpen={studioModalOpen}
        isEditing={Boolean(editingStudioId)}
        form={studioForm}
        onChange={setStudioForm}
        cinemas={cinemas}
        submitting={savingStudio}
        onClose={() => setStudioModalOpen(false)}
        onSubmit={handleSaveStudio}
      />

      <StudioSeatMapModal studio={seatMapStudio} isOpen={!!seatMapStudio} onClose={() => setSeatMapStudio(null)} />
    </div>
  );
}
