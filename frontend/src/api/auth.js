import api from './client';

export const authApi = {
   register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data; // return data trả về dữ liệu phản hồi từ API sau khi thực hiện đăng ký tài khoản. Dữ liệu này có thể chứa thông tin về người dùng mới được tạo, thông báo thành công hoặc bất kỳ dữ liệu liên quan nào khác mà API trả về.
  },
    login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
   logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignored
    }
  },
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.user;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put('/auth/update-profile', payload);
    return data.user;
  },
   changePassword: async (payload) => {
    const { data } = await api.put('/auth/change-password', payload);
    return data;
  },


  requestPasswordReset: async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
   resetPassword: async (payload) => {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },
   activateStaff: async (payload) => {
     const { data } = await api.post('/auth/activate-staff', payload);
     return data;
   },

 getMyBookings: async (params = {}) => {
    const { data } = await api.get('/auth/my-bookings', { params });
    return data;
  },
  getMyMembership: async () => {
    const { data } = await api.get('/auth/my-membership');
    return data.membership;
  },
};
