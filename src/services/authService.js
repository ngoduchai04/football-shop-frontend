
import api from "./api";

// Đăng nhập tài khoản
export const loginUser = async (email, password) => {
  const response = await api.post("/api/auth/login", {
    email,
    password,
  });

  return response.data;
};

// Đăng ký tài khoản
export const registerUser = async (userData) => {
  const response = await api.post(
    "/api/auth/register",
    userData
  );

  return response.data;
};

// Lưu JWT trong phiên trình duyệt
export const saveToken = (token) => {
  sessionStorage.setItem("footballshop_token", token);
};

// Lấy JWT đã lưu
export const getToken = () => {
  return sessionStorage.getItem("footballshop_token");
};

// Kiểm tra có JWT hay không
export const isAuthenticated = () => {
  return Boolean(getToken());
};

// Đăng xuất
export const logoutUser = () => {
  sessionStorage.removeItem("footballshop_token");
};
