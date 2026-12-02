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
  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.user;
  },
  requestPasswordReset: async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },
   resetPassword: async (payload) => {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },

 getMyBookings: async (params = {}) => {
    const { data } = await api.get('/auth/my-bookings', { params });
    return data;
  }
};
