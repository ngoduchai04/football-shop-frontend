
import api from "./api";

// ======================================
// LẤY GIỎ HÀNG CỦA NGƯỜI DÙNG
// ======================================

export const getCart = async () => {
  const response = await api.get("/api/cart");
  return response.data;
};

// ======================================
// THÊM SẢN PHẨM VÀO GIỎ HÀNG
// ======================================

export const addToCart = async (variantId, quantity = 1) => {
  const response = await api.post("/api/cart/items", {
    variantId,
    quantity,
  });

  return response.data;
};

// ======================================
// CẬP NHẬT SỐ LƯỢNG
// ======================================

export const updateCartItem = async (
  cartItemId,
  quantity,
  variantId
) => {
  const response = await api.put(
    `/api/cart/items/${cartItemId}`,
    {
      variantId,
      quantity,
    }
  );

  return response.data;
};

// ======================================
// XÓA SẢN PHẨM KHỎI GIỎ
// ======================================

export const removeCartItem = async (cartItemId) => {
  const response = await api.delete(
    `/api/cart/items/${cartItemId}`
  );

  return response.data;
};
