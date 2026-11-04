import { useEffect, useRef, useState } from "react";

// FOOTBALL VINTAGE / PRODUCT GALLERY
// Compatible with <ProductGallery productName={...} images={[{imageId, imageUrl}, ...]} />

const SWIPE_THRESHOLD = 55;

function Photo({
  image,
  productName,
  position,
  onError,
  fit = "contain",
  className = "",
}) {
  if (!image?.imageUrl) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center text-[#857d73]">
        <span aria-hidden="true" className="text-5xl">
          ◇
        </span>
        <p className="text-sm">Không thể hiển thị ảnh này</p>
      </div>
    );
  }

  return (
    <img
      src={image.imageUrl}
      alt={`${productName || "Sản phẩm"} - ảnh ${position + 1}`}
      onError={() => onError(image.imageUrl)}
      className={`block h-full w-full select-none ${fit === "cover" ? "object-cover" : "object-contain"} ${className}`}
      draggable={false}
    />
  );
}

export default function ProductGallery({
  productName = "Sản phẩm",
  images = [],
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [failedUrls, setFailedUrls] = useState({});
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  // Signature is stable even when ProductDetail reconstructs its images array.
  // This prevents the gallery jumping to image #1 after unrelated React renders.
  const imageSignature = images
    .map((item) => `${item?.imageId ?? ""}:${item?.imageUrl ?? ""}`)
    .join("|");

  useEffect(() => {
    setIndex(0);
    setFailedUrls({});
    setZoomOpen(false);
  }, [productName, imageSignature]);

  const visibleImages = images.filter(
    (item) =>
      typeof item?.imageUrl === "string" &&
      item.imageUrl.trim() &&
      !failedUrls[item.imageUrl],
  );
  const count = visibleImages.length;
  const currentIndex = count ? ((index % count) + count) % count : 0;
  const currentImage = visibleImages[currentIndex] ?? null;
  const canNavigate = count > 1;

  const markImageFailed = (url) =>
    setFailedUrls((prev) => ({ ...prev, [url]: true }));

  const goTo = (target) => {
    if (!canNavigate) return;
    const nextIndex = ((target % count) + count) % count;
    if (nextIndex === currentIndex) return;
    setDirection(target > currentIndex ? 1 : -1);
    setIndex(nextIndex);
  };

  const previous = () => {
    if (!canNavigate) return;
    setDirection(-1);
    setIndex((current) => (current - 1 + count) % count);
  };
  const next = () => {
    if (!canNavigate) return;
    setDirection(1);
    setIndex((current) => (current + 1) % count);
  };

  const startDrag = (event) => {
    if (!canNavigate) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragStart.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
    };
    setIsDragging(false);
  };

  const endDrag = (event) => {
    if (!dragStart.current || dragStart.current.id !== event.pointerId) return;
    const dx = event.clientX - dragStart.current.x;
    const dy = event.clientY - dragStart.current.y;
    dragStart.current = null;
    setIsDragging(false);
    if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) next();
      else previous();
    }
  };

  const openZoom = () => {
    if (!currentImage) return;
    previousFocusRef.current = document.activeElement;
    setZoomOpen(true);
  };
  const closeZoom = () => setZoomOpen(false);

  useEffect(() => {
    if (!zoomOpen) return undefined;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = oldOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [zoomOpen]);

  useEffect(() => {
    if (!zoomOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeZoom();
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previous();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        next();
      }
      if (event.key === "Tab") {
        const dialog = document.getElementById("fv-product-gallery-dialog");
        const focusables = Array.from(
          dialog?.querySelectorAll("button:not([disabled])") ?? [],
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen, count]);

  return (
    <div className="fv-premium-gallery">
      <div
        className="group relative overflow-hidden border border-[#d9d0c0] bg-[#ede8df]"
        onPointerDown={startDrag}
        onPointerMove={(event) => {
          if (
            dragStart.current &&
            Math.abs(event.clientX - dragStart.current.x) > 15
          ) {
            setIsDragging(true);
          }
        }}
        onPointerUp={endDrag}
        onPointerCancel={() => {
          dragStart.current = null;
          setIsDragging(false);
        }}
        style={{
          touchAction: "pan-y",
          cursor: canNavigate ? (isDragging ? "grabbing" : "grab") : "default",
        }}
        aria-label={`Thư viện ảnh ${productName}`}
      >
        <div className="relative h-[430px] sm:h-[560px] lg:h-[600px]">
          <div
            key={`${currentImage?.imageUrl ?? "empty"}-${direction}`}
            className={`fv-gallery-slide h-full w-full ${direction < 0 ? "fv-gallery-from-left" : "fv-gallery-from-right"}`}
          >
            <Photo
              image={currentImage}
              productName={productName}
              position={currentIndex}
              onError={markImageFailed}
            />
          </div>

          <span className="pointer-events-none absolute left-4 top-4 z-10 border border-[#792f3b]/25 bg-[#f7f4ed]/95 px-3 py-2 text-[10px] font-black tracking-[0.12em] text-[#792f3b]">
            FV / HERITAGE SPORTSWEAR
          </span>

          {currentImage && (
            <button
              type="button"
              onClick={openZoom}
              aria-label="Mở ảnh phóng lớn"
              title="Xem ảnh phóng lớn"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center border border-[#d9d0c0] bg-[#f7f4ed]/95 text-xl text-[#792f3b] shadow-sm transition duration-300 hover:scale-105 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#792f3b]"
            >
              ⤢
            </button>
          )}

          {canNavigate && (
            <>
              <button
                type="button"
                onClick={previous}
                aria-label="Xem ảnh trước"
                className="absolute left-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9d0c0] bg-[#f7f4ed]/95 text-3xl text-[#792f3b] shadow-sm transition duration-300 hover:bg-[#792f3b] hover:text-white focus-visible:outline-2 focus-visible:outline-[#792f3b]"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Xem ảnh tiếp theo"
                className="absolute right-3 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#d9d0c0] bg-[#f7f4ed]/95 text-3xl text-[#792f3b] shadow-sm transition duration-300 hover:bg-[#792f3b] hover:text-white focus-visible:outline-2 focus-visible:outline-[#792f3b]"
              >
                ›
              </button>
              <span
                className="pointer-events-none absolute bottom-4 right-4 z-10 bg-[#f7f4ed]/95 px-3 py-2 text-xs font-bold text-[#792f3b]"
                aria-live="polite"
              >
                {currentIndex + 1} / {count}
              </span>
            </>
          )}
        </div>
      </div>

      {canNavigate && (
        <div
          className="mt-4 flex gap-3 overflow-x-auto pb-2"
          aria-label="Các ảnh sản phẩm"
        >
          {visibleImages.map((image, i) => (
            <button
              key={`${image.imageId ?? "main"}-${image.imageUrl}`}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Chọn ảnh số ${i + 1}`}
              aria-pressed={currentIndex === i}
              className={`h-[90px] w-[90px] shrink-0 overflow-hidden border-2 bg-[#ede8df] p-1 transition duration-300 hover:-translate-y-1 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#792f3b] sm:h-[105px] sm:w-[105px] ${currentIndex === i ? "border-[#792f3b]" : "border-[#d9d0c0] hover:border-[#a67980]"}`}
            >
              <img
                src={image.imageUrl}
                alt=""
                loading="lazy"
                onError={() => markImageFailed(image.imageUrl)}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {zoomOpen && currentImage && (
        <div
          id="fv-product-gallery-dialog"
          role="dialog"
          aria-modal="true"
          aria-label={`Xem ảnh phóng lớn: ${productName}`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111]/95 p-4 sm:p-8"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeZoom();
          }}
        >
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeZoom}
            aria-label="Đóng ảnh phóng lớn"
            className="absolute right-5 top-5 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-[#f7f4ed] text-2xl text-[#792f3b] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            ×
          </button>
          <div className="flex h-full w-full max-w-6xl flex-col items-center justify-center gap-3">
            <div className="relative flex min-h-0 w-full flex-1 items-center justify-center gap-2">
              {canNavigate && (
                <button
                  type="button"
                  onClick={previous}
                  aria-label="Ảnh trước"
                  className="z-10 shrink-0 rounded-full bg-[#f7f4ed] px-3 py-2 text-3xl text-[#792f3b] transition hover:bg-white sm:px-4"
                >
                  ‹
                </button>
              )}
              <div className="min-h-0 min-w-0 flex-1 self-stretch">
                <Photo
                  image={currentImage}
                  productName={productName}
                  position={currentIndex}
                  onError={markImageFailed}
                  className="max-h-full"
                />
              </div>
              {canNavigate && (
                <button
                  type="button"
                  onClick={next}
                  aria-label="Ảnh tiếp theo"
                  className="z-10 shrink-0 rounded-full bg-[#f7f4ed] px-3 py-2 text-3xl text-[#792f3b] transition hover:bg-white sm:px-4"
                >
                  ›
                </button>
              )}
            </div>
            <div className="shrink-0 text-center text-xs font-semibold tracking-[0.1em] text-[#f7f4ed]">
              {productName} · {currentIndex + 1}/{count}{" "}
              <span className="ml-2 hidden text-white/65 sm:inline">
                ESC để đóng · ← → để chuyển ảnh
              </span>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fv-gallery-slide-in-right {
          from { opacity: .35; transform: translateX(24px) scale(1.012); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes fv-gallery-slide-in-left {
          from { opacity: .35; transform: translateX(-24px) scale(1.012); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        .fv-gallery-from-right { animation: fv-gallery-slide-in-right 420ms cubic-bezier(.22,1,.36,1) both; }
        .fv-gallery-from-left { animation: fv-gallery-slide-in-left 420ms cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .fv-gallery-from-right, .fv-gallery-from-left { animation: none !important; }
          .fv-premium-gallery button { transition: none !important; }
        }
      `}</style>
    </div>
  );
}
