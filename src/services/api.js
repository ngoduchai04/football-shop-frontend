
import axios from "axios";

// Cấu hình kết nối Spring Boot
const api = axios.create({
  baseURL: "http://localhost:8080",
  headers: {
    "Content-Type": "application/json",
  },
});

// Tự động thêm JWT vào request nếu có
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(
      "footballshop_token"
    );

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
