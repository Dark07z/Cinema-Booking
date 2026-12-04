import api from './client';

export const bookingApi = {
  createBooking: async (payload) => {
    const { data } = await api.post('/bookings', payload);
    return data;
  },

  getBookingById: async (id) => {
    const { data } = await api.get(`/bookings/${id}`);
    return data.data;
  },

  cancelBooking: async (id) => {
    const { data } = await api.put(`/bookings/${id}/cancel`);
    return data;
  },

  sendTicketEmail: async (id) => {
    const { data } = await api.post(`/bookings/${id}/send-email`);
    return data;
  },

  getBookingByCode: async (code) => {
    const { data } = await api.get(`/bookings/code/${encodeURIComponent(code)}`);
    return data.data;
  },

  checkInBooking: async (codeOrPayload) => {
    const payload = typeof codeOrPayload === 'string' ? { code: codeOrPayload } : codeOrPayload;
    const { data } = await api.post('/bookings/check-in', payload);
    return data;
  },

  getBookings: async (params = {}) => {
    const { data } = await api.get('/bookings', { params });
    return data;
  },

  adminCancelBooking: async (id, reason = '') => {
    const { data } = await api.put(`/bookings/${id}/admin-cancel`, { reason });
    return data;
  },

  deleteBooking: async (id) => {
    const { data } = await api.delete(`/bookings/${id}`);
    return data;
  },
};
