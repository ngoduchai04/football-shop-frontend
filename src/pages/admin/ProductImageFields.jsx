import { useEffect, useState } from "react";
import api from "../../services/api";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export function checkImages(files) {
  for (const file of files) {
    if (!ALLOWED.includes(file.type)) return `File ${file.name}: chỉ chấp nhận JPG, PNG hoặc WebP.`;
    if (file.size > MAX_BYTES) return `File ${file.name}: vượt quá 5 MB.`;
  }
  return "";
}

export async function uploadProductImage(file) {
  const data = new FormData();
  data.append("file", file);
  // Không tự đặt Content-Type: browser cần tự sinh multipart boundary.
  const response = await api.post("/api/admin/uploads/images", data, {
    // Ghi đè mặc định application/json của axios instance (nếu có).
    // Axios sẽ tự tạo boundary multipart trong môi trường trình duyệt.
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (!response.data?.imageUrl) throw new Error("API upload không trả về imageUrl.");
  return response.data.imageUrl;
}

export async function addExtraImage(productId, imageUrl, sortOrder) {
  await api.post(`/api/admin/products/${productId}/images`, { imageUrl, sortOrder });
}

export async function deleteExtraImage(productId, imageId) {
  await api.delete(`/api/admin/products/${productId}/images/${imageId}`);
}

function FileThumbnail({ file, label }) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) { setPreview(""); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="overflow-hidden border border-[#d9d0c0] bg-[#ebe5da]">
      <div className="aspect-[4/5] bg-[#ebe5da]">
        {preview ? <img src={preview} alt={label} className="h-full w-full object-contain" /> : null}
      </div>
      <p className="truncate px-2 py-2 text-xs text-[#68635c]" title={file?.name}>{file?.name}</p>
    </div>
  );
}

export default function ProductImageFields({
  coverFile, onCoverFileChange, extraFiles, onExtraFilesChange,
  existingImages = [], removedIds = [], onRemovedIdsChange,
  disabled = false, validationError = "",
}) {
  const removedSet = new Set(removedIds);
  const visibleExisting = existingImages.filter((item) => !removedSet.has(item.imageId));

  return (
    <div className="space-y-5 border-t border-[#e4ded4] pt-6">
      <div>
        <h3 className="text-lg font-bold text-[#1c1b19]">Ảnh sản phẩm từ máy tính</h3>
        <p className="mt-2 text-sm leading-6 text-[#68635c]">
          JPG, PNG, WebP · tối đa 5 MB/ảnh. Ảnh đại diện hiển thị ngoài cửa hàng; ảnh phụ dùng cho gallery chi tiết.
        </p>
      </div>
      {validationError && <p role="alert" className="bg-[#f1e4e3] p-3 text-sm text-[#792f3b]">{validationError}</p>}
      <div>
        <label htmlFor="fv-cover-image" className="mb-2 block text-sm font-semibold text-[#302c29]">Ảnh đại diện</label>
        <input id="fv-cover-image" type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled}
          onChange={(e) => { onCoverFileChange(e.target.files?.[0] || null); e.target.value = ""; }}
          className="block w-full cursor-pointer border border-[#d9d0c0] bg-[#fffdf9] p-3 text-sm text-[#1c1b19] file:mr-4 file:border-0 file:bg-[#792f3b] file:px-4 file:py-2 file:font-bold file:text-white" />
        {coverFile && <div className="mt-3 max-w-40"><FileThumbnail file={coverFile} label="Ảnh đại diện mới" />
          <button type="button" disabled={disabled} onClick={() => onCoverFileChange(null)} className="mt-2 text-xs font-bold text-[#792f3b] hover:underline">Bỏ ảnh vừa chọn</button></div>}
      </div>
      <div>
        <label htmlFor="fv-extra-images" className="mb-2 block text-sm font-semibold text-[#302c29]">Ảnh phụ cho thư viện ảnh</label>
        <input id="fv-extra-images" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={disabled}
          onChange={(e) => {
            const picked = Array.from(e.target.files || []);
            if (picked.length) onExtraFilesChange([...extraFiles, ...picked]);
            e.target.value = "";
          }} className="block w-full cursor-pointer border border-[#d9d0c0] bg-[#fffdf9] p-3 text-sm text-[#1c1b19] file:mr-4 file:border-0 file:bg-[#792f3b] file:px-4 file:py-2 file:font-bold file:text-white" />
        {extraFiles.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {extraFiles.map((file, index) => (
              <div key={`${file.name}-${file.lastModified}-${index}`}>
                <FileThumbnail file={file} label={`Ảnh phụ mới ${index + 1}`} />
                <button type="button" disabled={disabled} onClick={() => onExtraFilesChange(extraFiles.filter((_, i) => i !== index))}
                  className="mt-2 text-xs font-bold text-[#792f3b] hover:underline">Bỏ ảnh này</button>
              </div>
            ))}
          </div>
        )}
      </div>
      {existingImages.length > 0 && (
        <div>
          <h4 className="mb-3 text-sm font-bold">Ảnh phụ đang lưu ({visibleExisting.length})</h4>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {existingImages.map((item) => {
              const removed = removedSet.has(item.imageId);
              return (
                <div key={item.imageId} className={removed ? "opacity-45" : ""}>
                  <div className="aspect-[4/5] overflow-hidden border border-[#d9d0c0] bg-[#ebe5da]">
                    <img src={item.imageUrl} alt={`Ảnh phụ ${item.imageId}`} loading="lazy" className="h-full w-full object-contain" />
                  </div>
                  <button type="button" disabled={disabled} className="mt-2 text-xs font-bold text-[#792f3b] hover:underline"
                    onClick={() => onRemovedIdsChange(removed ? removedIds.filter((x) => x !== item.imageId) : [...removedIds, item.imageId])}>
                    {removed ? "Hoàn tác xóa" : "Đánh dấu xóa"}
                  </button>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-[#857d73]">Ảnh đánh dấu xóa chỉ bị xóa khỏi bảng ProductImages sau khi bấm Lưu thay đổi. File vật lý vẫn được giữ để tránh ảnh hưởng ảnh khác.</p>
        </div>
      )}
    </div>
  );
}
