/**
 * Football Vintage - Image URL Resolver
 *
 * Chuyển ảnh upload trên localhost:8080 thành
 * đường dẫn tương đối để Vite Proxy xử lý.
 *
 * Giữ nguyên ảnh từ public/images và URL bên ngoài.
 */

export function resolveImageUrl(value) {
  if (typeof value !== "string") {
    return "";
  }

  const url = value.trim();

  if (!url) {
    return "";
  }

  // Ảnh có sẵn trong public/images
  if (url.startsWith("/")) {
    return url;
  }

  try {
    const parsed = new URL(url);

    const isLocalBackend =
      ["localhost", "127.0.0.1"].includes(parsed.hostname) &&
      parsed.port === "8080";

    const isUploadedImage = parsed.pathname.startsWith("/api/uploads/images/");

    if (isLocalBackend && isUploadedImage) {
      return parsed.pathname + parsed.search;
    }

    // Giữ nguyên ảnh từ nguồn bên ngoài
    return url;
  } catch {
    return url;
  }
}
