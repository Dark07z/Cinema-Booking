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
};
