
import api from "./api";

// ======================================
// 1. TẠO ĐƠN HÀNG TỪ GIỎ
// ======================================

export const createOrder = async (orderData) => {
  const response = await api.post(
    "/api/orders",
    orderData
  );

  return response.data;
};

// ======================================
// 2. LẤY LỊCH SỬ ĐƠN HÀNG
// ======================================

export const getMyOrders = async () => {
  const response = await api.get(
    "/api/orders"
  );

  return response.data;
};

// ======================================
// 3. LẤY CHI TIẾT ĐƠN HÀNG
// ======================================

export const getOrderById = async (orderId) => {
  const response = await api.get(
    `/api/orders/${orderId}`
  );

  return response.data;
};

// ======================================
// 4. HỦY ĐƠN HÀNG
// ======================================

export const cancelOrder = async (orderId) => {
  const response = await api.patch(
    `/api/orders/${orderId}/cancel`
  );

  return response.data;
};

// ======================================
// 5. ẨN ĐƠN KHỎI LỊCH SỬ
// ======================================

export const hideOrder = async (orderId) => {
  const response = await api.patch(
    `/api/orders/${orderId}/hide`
  );

  return response.data;
};
