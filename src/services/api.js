import axios from "axios";

// Kết nối Backend thông qua Vite Proxy.
// Sử dụng URL tương đối để hoạt động trên
// cả máy tính và điện thoại.

const api = axios.create({
  baseURL: "",
  headers: {
    "Content-Type": "application/json",
  },
});

// Tự động thêm JWT vào request nếu có.
// Giữ nguyên cơ chế xác thực hiện tại.
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("footballshop_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

export default api;
