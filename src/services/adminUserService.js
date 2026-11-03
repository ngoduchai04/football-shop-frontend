
import api from "./api";

// ======================================
// 1. LẤY DANH SÁCH NGƯỜI DÙNG
// ======================================

export const getAllAdminUsers = async () => {
  const response = await api.get("/api/admin/users");

  return response.data;
};

// ======================================
// 2. LẤY CHI TIẾT NGƯỜI DÙNG
// ======================================

export const getAdminUserById = async (userId) => {
  const response = await api.get(
    `/api/admin/users/${userId}`
  );

  return response.data;
};

// ======================================
// 3. KHÓA TÀI KHOẢN
// ======================================

export const lockAdminUser = async (userId) => {
  const response = await api.put(
    `/api/admin/users/${userId}/lock`
  );

  return response.data;
};

// ======================================
// 4. MỞ KHÓA TÀI KHOẢN
// ======================================

export const unlockAdminUser = async (userId) => {
  const response = await api.put(
    `/api/admin/users/${userId}/unlock`
  );

  return response.data;
};
