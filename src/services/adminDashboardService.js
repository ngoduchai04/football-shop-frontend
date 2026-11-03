
import {
  getAdminProducts,
} from "./adminProductService";

import {
  getAllAdminOrders,
} from "./adminOrderService";

import {
  getAllAdminUsers,
} from "./adminUserService";

// Chuyển phản hồi API về danh sách
const extractList = (data, key) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.[key])) {
    return data[key];
  }

  if (Array.isArray(data?.content)) {
    return data.content;
  }

  throw new Error(
    `Dữ liệu ${key} từ Backend không hợp lệ.`
  );
};

// Đọc trạng thái đơn hàng
const getOrderStatus = (order) => {
  const info = order.order ?? order;

  return String(
    info.status ??
    info.orderStatus ??
    ""
  ).toUpperCase();
};

// Đọc tổng tiền đơn hàng
const getOrderAmount = (order) => {
  const info = order.order ?? order;

  const amount =
    info.totalAmount ??
    info.totalPrice ??
    info.grandTotal ??
    info.total;

  if (amount == null) {
    return null;
  }

  const value = Number(amount);

  return Number.isFinite(value) ? value : null;
};

// Lấy thống kê Dashboard
export const getAdminDashboardStats = async () => {
  const [productData, orderData, userData] =
    await Promise.all([
      getAdminProducts(),
      getAllAdminOrders(),
      getAllAdminUsers(),
    ]);

  const products = extractList(productData, "products");
  const orders = extractList(orderData, "orders");
  const users = extractList(userData, "users");

  const completedOrders = orders.filter((order) =>
    ["DELIVERED", "COMPLETED"].includes(
      getOrderStatus(order)
    )
  );

  const amounts = completedOrders.map(getOrderAmount);

  const completedRevenue =
    amounts.every((amount) => amount !== null)
      ? amounts.reduce((sum, amount) => sum + amount, 0)
      : null;

  const pendingOrders = orders.filter(
    (order) => getOrderStatus(order) === "PENDING"
  );

  return {
    totalProducts: products.length,
    totalOrders: orders.length,
    totalUsers: users.length,
    pendingOrders: pendingOrders.length,
    completedOrders: completedOrders.length,
    completedRevenue,
    recentOrders: orders,
  };
};
