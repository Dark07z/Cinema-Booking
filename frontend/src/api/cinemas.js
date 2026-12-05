import api from './client';

export const cinemaApi = {
  // Locations
  getLocations: async () => {
    const { data } = await api.get('/locations');
    return data.data || [];
  },
  createLocation: async (payload) => {
    const { data } = await api.post('/locations', payload);
    return data;
  },
  updateLocation: async (id, payload) => {
    const { data } = await api.put(`/locations/${id}`, payload);
    return data;
  },
  deleteLocation: async (id) => {
    const { data } = await api.delete(`/locations/${id}`);
    return data;
  },

  // Cinemas (Bioskop)
  getCinemas: async (all = false) => {
    const { data } = await api.get('/bioskops', { params: { all } });
    return data.data || [];
  },
  getCinemaById: async (id) => {
    const { data } = await api.get(`/bioskops/${id}`);
    return data.data;
  },
  createCinema: async (payload) => {
    const { data } = await api.post('/bioskops', payload);
    return data;
  },
  updateCinema: async (id, payload) => {
    const { data } = await api.put(`/bioskops/${id}`, payload);
    return data;
  },
  deleteCinema: async (id) => {
    const { data } = await api.delete(`/bioskops/${id}`);
    return data;
  },

  // Studios
  getStudios: async () => {
    const { data } = await api.get('/studios');
    return data.data || [];
  },
  createStudio: async (payload) => {
    const { data } = await api.post('/studios', payload);
    return data;
  },
  updateStudio: async (id, payload) => {
    const { data } = await api.put(`/studios/${id}`, payload);
    return data;
  },
  deleteStudio: async (id) => {
    const { data } = await api.delete(`/studios/${id}`);
    return data;
  },

  // Seats
  getSeatsByStudio: async (studioId) => {
    const { data } = await api.get(`/seats/studio/${studioId}`, {
      params: { includeInactive: true },
    });
    return data;
  },
  generateSeats: async (studioId, layoutType = 'with_couple', overwrite = true) => {
    const { data } = await api.post('/seats/generate', { studioId, layoutType, overwrite });
    return data;
  },
  updateSeat: async (seatId, payload) => {
    const { data } = await api.put(`/seats/${seatId}`, payload);
    return data;
  },
  deleteAllSeatsByStudio: async (studioId) => {
    const { data } = await api.delete(`/seats/studio/${studioId}`);
    return data;
  },
};
