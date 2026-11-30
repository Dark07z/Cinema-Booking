import api from './client';

export const authApi = {
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.user;
  },
};
