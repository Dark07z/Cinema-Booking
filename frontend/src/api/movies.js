import api from './client';

export const movieApi = {
  getMovies: async (params = {}) => {
    const { data } = await api.get('/movies', { params });
    return data;
  },

  getNowShowing: async () => {
    const { data } = await api.get('/movies/now-showing');
    return data.data || [];
  },

  getComingSoon: async () => {
    const { data } = await api.get('/movies/coming-soon');
    return data.data || [];
  },

  getMovieById: async (id) => {
    const { data } = await api.get(`/movies/${id}`);
    return data.data;
  },

  // Admin APIs
  createMovie: async (payload) => {
    const { data } = await api.post('/movies', payload);
    return data;
  },

  bulkImportMovies: async (payload) => {
    const { data } = await api.post('/movies/bulk-import', payload);
    return data;
  },

  updateMovie: async (id, payload) => {
    const { data } = await api.put(`/movies/${id}`, payload);
    return data;
  },

  deleteMovie: async (id) => {
    const { data } = await api.delete(`/movies/${id}`);
    return data;
  },
};
