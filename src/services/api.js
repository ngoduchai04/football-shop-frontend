import axios from "axios";

// API dùng đường dẫn tương đối qua Vite Proxy.
const api = axios.create({
  baseURL: "",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("footballshop_token");

    const url = config.url || "";

    // Không gửi JWT cũ khi đăng nhập hoặc đăng ký.
    const isPublicAuthRequest = /^\/api\/auth\/(login|register)(?:\?|$)/.test(
      url,
    );

    if (isPublicAuthRequest) {
      delete config.headers.Authorization;
    } else if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export default api;
