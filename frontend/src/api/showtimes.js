import api from './client';

export const showtimeApi = {
  getAllShowtimes: async (params = {}) => {
    const { data } = await api.get('/showtimes', { params });
    return data;
  },

  getShowtimesByMovie: async (movieId) => {
    const { data } = await api.get(`/showtimes/movies/${movieId}/showtimes`);
    return data.data || [];
  },

  getShowtimeById: async (id) => {
    const { data } = await api.get(`/showtimes/showtimes/${id}`);
    return data.data;
  },

  getSeatAvailability: async (showtimeId) => {
    const { data } = await api.get(`/showtimes/showtimes/${showtimeId}/seats`);
    return data;
  },

  // Admin APIs
  createShowtime: async (payload) => {
    const { data } = await api.post('/showtimes/showtimes', payload);
    return data;
  },

  updateShowtime: async (id, payload) => {
    const { data } = await api.put(`/showtimes/showtimes/${id}`, payload);
    return data;
  },

  deleteShowtime: async (id) => {
    const { data } = await api.delete(`/showtimes/showtimes/${id}`);
    return data;
  },
};
