import api from './client';

export const showtimeApi = {
  getShowtimeById: async (id) => {
    const { data } = await api.get(`/showtimes/showtimes/${id}`);
    return data.data;
  },

  getSeatAvailability: async (showtimeId) => {
    const { data } = await api.get(`/showtimes/showtimes/${showtimeId}/seats`);
    return data;
  },
};
