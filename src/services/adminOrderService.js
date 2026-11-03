
import api from "./api";

// ======================================
// 1. LẤY TẤT CẢ ĐƠN HÀNG
// ======================================

export const getAllAdminOrders = async () => {
  const response = await api.get("/api/admin/orders");

  return response.data;
};

// ======================================
// 2. LẤY CHI TIẾT ĐƠN HÀNG
// ======================================

export const getAdminOrderById = async (orderId) => {
  const response = await api.get(
    `/api/admin/orders/${orderId}`
  );

  return response.data;
};

// ======================================
// 3. CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG
// ======================================

export const updateAdminOrderStatus = async (
  orderId,
  status
) => {
  const response = await api.put(
    `/api/admin/orders/${orderId}/status`,
    {
      status,
    }
  );

  return response.data;
};
