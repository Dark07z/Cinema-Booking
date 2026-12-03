import api from './client';

export const adminApi = {
  getUsers: async (params = {}) => { 
    const { data } = await api.get('/admin/users', { params });
    return data;
  },

  updateUserRole: async (id, role) => {
    const { data } = await api.put(`/admin/users/${id}/role`, { role });
    return data;
  },

  updateUserPoints: async (id, payload) => {
    const { data } = await api.put(`/admin/users/${id}/points`, payload);
    return data;
  },

  setUserLock: async (id, isLocked) => {
    const { data } = await api.put(`/admin/users/${id}/lock`, { isLocked });
    return data;
  },

  deleteUser: async (id) => {
    const { data } = await api.delete(`/admin/users/${id}`);
    return data;
  },
};