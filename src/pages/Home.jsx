import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { getAllProducts } from "../services/productService";
import ProductCard from "../components/ProductCard";

// ======================================
// FOOTBALL VINTAGE - CẤU HÌNH
// ======================================

const BANNER_DURATION = 5000;
const PRODUCT_DURATION = 4000;

const CATEGORIES = [
  { id: "all", label: "ALL" },
  { id: "1", label: "JACKETS" },
  { id: "2", label: "TEES & POLOS" },
];

const slides = [
  {
    id: 1,
    image: "/images/banner-clubs.jpg",
    position: "center",
    eyebrow: "FOOTBALL VINTAGE / NEW ERA",
    title1: "Sport is a",
    title2: "lifestyle.",
    description:
      "Không chỉ dành cho sân cỏ. Khám phá thời trang thể thao lấy cảm hứng từ văn hóa bóng đá, thiết kế cổ điển và phong cách hiện đại.",
    button: "EXPLORE COLLECTION",
    link: "/products",
    label: "THE HERITAGE COLLECTION",
    subtitle: "SPORT × FASHION",
  },
  {
    id: 2,
    image: "/images/banner-clubs-2.jpg",
    position: "62% 62%",
    eyebrow: "VINTAGE SPORTSWEAR / JACKETS",
    title1: "Made for",
    title2: "the streets.",
    description:
      "Track jacket, áo khoác retro và những đường sọc thể thao cổ điển. Mang tinh thần vận động vào phong cách hằng ngày.",
    button: "SHOP JACKETS",
    link: "/products?category=1",
    label: "VINTAGE JACKETS",
    subtitle: "HERITAGE IN MOTION",
  },
  {
    id: 3,
    image: "/images/banner-clubs-3.jpg",
    position: "62% 15%",
    eyebrow: "EVERYDAY STYLE / TEES & POLOS",
    title1: "Wear your",
    title2: "identity.",
    description:
      "Áo phông, polo và những thiết kế thể thao sáng tạo. Một chút cảm hứng bóng đá, một phong cách rất riêng.",
    button: "SHOP TEES & POLOS",
    link: "/products?category=2",
    label: "SPORT FASHION EDIT",
    subtitle: "MATCHDAY TO EVERYDAY",
  },
];

// ======================================
// HÀM HỖ TRỢ
// ======================================

// Trộn thứ tự sản phẩm mỗi khi tải lại trang chủ.
// Fisher–Yates: tạo mảng mới, không thay đổi dữ liệu API.
function shuffleProducts(items) {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function matchesCategory(product, category) {
  if (category === "all") return true;

  if (product.categoryId !== undefined && product.categoryId !== null) {
    return String(product.categoryId) === category;
  }

  const name = normalizeText(product.categoryName);

  if (category === "1") {
    return name === normalizeText("Áo khoác thời trang");
  }

  if (category === "2") {
    return name === normalizeText("Áo phông & Polo thể thao");
  }

  return false;
}

// ======================================
// COMPONENT ẢNH BANNER
// ======================================

function BannerImage({ slide, active }) {
  const [src, setSrc] = useState(slide.image);

  return (
    <img
      src={src}
      alt={`Football Vintage - Bộ sưu tập ${slide.id}`}
      onError={() => {
        if (src !== "/images/banner-clubs.jpg") {
          setSrc("/images/banner-clubs.jpg");
        }
      }}
      className={`absolute inset-0 h-full w-full object-cover transition-all duration-[1200ms] ease-in-out motion-reduce:transition-none ${
        active ? "scale-100 opacity-100" : "scale-105 opacity-0"
      }`}
      style={{
        objectPosition: slide.position,
      }}
    />
  );
}

// ======================================
// SCROLL REVEAL - CHỈ XUẤT HIỆN MỘT LẦN
// Không can thiệp banner hoặc vị trí cuộn carousel.
// ======================================

function Reveal({ children, className = "", delay = 0 }) {
  const elementRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Trình duyệt cũ: hiển thị ngay để không che nội dung.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={elementRef}
      className={`fv-scroll-reveal ${visible ? "fv-scroll-reveal-visible" : ""} ${className}`}
      style={{ "--fv-reveal-delay": `${delay}ms` }}
    >
      {children}
    </div>
  );
}

// ======================================
// TRANG CHỦ
// ======================================

function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("all");

  // Banner
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideCycle, setSlideCycle] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  // Carousel sản phẩm
  const [productIndex, setProductIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);
  const [pauseProducts, setPauseProducts] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const productViewportRef = useRef(null);

  const currentSlide = slides[activeSlide];

  // ======================================
  // 1. LẤY SẢN PHẨM TỪ BACKEND
  // ======================================

  useEffect(() => {
    let mounted = true;

    async function loadProducts() {
      try {
        const data = await getAllProducts();

        if (!Array.isArray(data)) {
          throw new Error("Dữ liệu API không hợp lệ.");
        }

        if (mounted) {
          setProducts(shuffleProducts(data));
          setError("");
        }
      } catch (err) {
        console.error("Lỗi tải sản phẩm:", err);

        if (mounted) {
          setError("Không thể tải sản phẩm từ Backend.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      mounted = false;
    };
  }, []);

  // ======================================
  // 2. RESPONSIVE + REDUCED MOTION
  // ======================================

  useEffect(() => {
    const updateLayout = () => {
      if (window.innerWidth >= 1024) {
        setVisibleCount(4);
      } else if (window.innerWidth >= 640) {
        setVisibleCount(2);
      } else {
        setVisibleCount(1);
      }
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateMotion = () => {
      setReduceMotion(motionQuery.matches);
    };

    updateLayout();
    updateMotion();

    window.addEventListener("resize", updateLayout);
    motionQuery.addEventListener("change", updateMotion);

    return () => {
      window.removeEventListener("resize", updateLayout);
      motionQuery.removeEventListener("change", updateMotion);
    };
  }, []);

  // ======================================
  // 3. TỰ ĐỘNG CHUYỂN BANNER
  // ======================================

  useEffect(() => {
    if (!autoPlay || reduceMotion) return;

    const timer = window.setTimeout(() => {
      setActiveSlide((previous) => (previous + 1) % slides.length);

      setSlideCycle((previous) => previous + 1);
    }, BANNER_DURATION);

    return () => window.clearTimeout(timer);
  }, [activeSlide, slideCycle, autoPlay, reduceMotion]);

  const goToSlide = (index) => {
    setActiveSlide(index);
    setSlideCycle((previous) => previous + 1);
  };

  // ======================================
  // 4. LỌC THEO HAI DANH MỤC MỚI
  // ======================================

  const filteredProducts = products.filter((product) =>
    matchesCategory(product, category),
  );

  const maxProductIndex = Math.max(0, filteredProducts.length - visibleCount);

  const safeProductIndex = Math.min(productIndex, maxProductIndex);

  // ======================================
  // 5. CUỘN NGANG ĐÚNG MỘT THẺ
  // ======================================

  useEffect(() => {
    const viewport = productViewportRef.current;

    if (!viewport) return;

    const firstCard = viewport.querySelector("[data-product-slide]");

    if (!firstCard) {
      viewport.scrollLeft = 0;
      return;
    }

    const cardWidth = firstCard.getBoundingClientRect().width;

    viewport.scrollTo({
      left: safeProductIndex * cardWidth,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }, [
    safeProductIndex,
    visibleCount,
    category,
    filteredProducts.length,
    reduceMotion,
  ]);

  const nextProduct = () => {
    setProductIndex((previous) => {
      const current = Math.min(previous, maxProductIndex);

      return current >= maxProductIndex ? 0 : current + 1;
    });
  };

  const previousProduct = () => {
    setProductIndex((previous) => {
      const current = Math.min(previous, maxProductIndex);

      return current <= 0 ? maxProductIndex : current - 1;
    });
  };

  // ======================================
  // 6. TỰ ĐỘNG TRƯỢT SẢN PHẨM
  // ======================================

  useEffect(() => {
    if (
      loading ||
      error ||
      pauseProducts ||
      reduceMotion ||
      maxProductIndex === 0
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setProductIndex((previous) => {
        const current = Math.min(previous, maxProductIndex);

        return current >= maxProductIndex ? 0 : current + 1;
      });
    }, PRODUCT_DURATION);

    return () => window.clearInterval(timer);
  }, [loading, error, pauseProducts, reduceMotion, maxProductIndex, category]);

  const changeCategory = (nextCategory) => {
    setCategory(nextCategory);
    setProductIndex(0);

    if (productViewportRef.current) {
      productViewportRef.current.scrollLeft = 0;
    }
  };

  // ======================================
  // 7. GIAO DIỆN
  // ======================================

  return (
    <div className="min-h-screen bg-[#f7f4ed] text-[#1c1b19]">
      {/* ================================= */}
      {/* HERO BANNER */}
      {/* ================================= */}

      <section className="overflow-hidden border-b border-[#d9d0c0]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[43%_57%]">
          {/* BÊN TRÁI */}
          <div className="relative z-10 flex min-h-[510px] flex-col justify-center px-6 py-12 lg:px-12">
            <div key={`slide-content-${activeSlide}`} className="fv-fade-up">
              <p className="mb-6 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
                {currentSlide.eyebrow}
              </p>

              <h1 className="font-serif text-[clamp(60px,6.5vw,105px)] font-bold leading-[0.92] tracking-[-0.065em]">
                {currentSlide.title1}

                <br />

                <span className="italic text-[#792f3b]">
                  {currentSlide.title2}
                </span>
              </h1>

              <p className="mt-8 max-w-[420px] text-sm leading-8 text-[#68635c]">
                {currentSlide.description}
              </p>

              <Link
                to={currentSlide.link}
                className="mt-9 inline-flex w-fit items-center gap-8 bg-[#792f3b] px-7 py-4 text-xs font-black uppercase tracking-[0.08em] text-white transition hover:bg-[#5f202e]"
              >
                {currentSlide.button}
                <span>→</span>
              </Link>
            </div>

            {/* ĐIỀU KHIỂN SLIDESHOW */}
            <div
              className="mt-12 flex items-center gap-5"
              role="group"
              aria-label="Chọn banner"
            >
              {slides.map((slide, index) => {
                const active = activeSlide === index;

                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goToSlide(index)}
                    aria-label={`Banner ${slide.id}`}
                    aria-current={active ? "true" : undefined}
                    className={`flex items-center gap-3 text-xs transition ${
                      active
                        ? "text-[#792f3b]"
                        : "text-[#928b82] hover:text-[#1c1b19]"
                    }`}
                  >
                    <span className={active ? "font-black" : ""}>
                      {String(slide.id).padStart(2, "0")}
                    </span>

                    <span
                      className={`relative block h-[2px] overflow-hidden ${
                        active ? "w-12 bg-[#792f3b]/20" : "w-4 bg-[#d9d0c0]"
                      }`}
                    >
                      {active && (
                        <span
                          key={`${activeSlide}-${slideCycle}`}
                          className="fv-progress absolute inset-y-0 left-0 bg-[#792f3b]"
                          style={{
                            animationDuration: `${BANNER_DURATION}ms`,
                            animationPlayState:
                              autoPlay && !reduceMotion ? "running" : "paused",
                          }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setAutoPlay((previous) => !previous);
                setSlideCycle((previous) => previous + 1);
              }}
              className="mt-5 w-fit text-xs text-[#857d73] hover:text-[#792f3b]"
            >
              {autoPlay ? "Ⅱ Tạm dừng" : "▶ Tiếp tục"}
            </button>
          </div>

          {/* BÊN PHẢI - ẢNH BANNER */}
          <div className="relative isolate min-h-[390px] overflow-hidden bg-[#f7f4ed] lg:min-h-[600px]">
            {slides.map((slide, index) => (
              <BannerImage
                key={slide.id}
                slide={slide}
                active={activeSlide === index}
              />
            ))}

            {/* HIỆU ỨNG HÒA NỀN KEM */}
            <div className="pointer-events-none absolute inset-0 bg-[#f7f4ed]/10" />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f7f4ed] via-[#f7f4ed]/25 to-transparent" />

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#f7f4ed]/70 via-transparent to-[#f7f4ed]/10" />

            {/* NHÃN TRÊN ẢNH */}
            <div
              key={`slide-label-${activeSlide}`}
              className="fv-fade-up absolute bottom-9 right-7 z-10 border-l-[3px] border-[#792f3b] bg-[#f7f4ed]/90 px-4 py-3 backdrop-blur-sm"
            >
              <p className="text-[10px] font-black uppercase tracking-[0.15em]">
                {currentSlide.label}
              </p>

              <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.12em] text-[#792f3b]">
                {currentSlide.subtitle}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================================= */}
      {/* HERITAGE STRIP */}
      {/* ================================= */}

      <div className="border-b border-[#d9d0c0] bg-[#ebe5da]">
        <Reveal className="mx-auto max-w-[1440px]">
          <div className="flex flex-wrap items-center justify-center gap-4 px-6 py-4 text-center text-[10px] font-black uppercase tracking-[0.2em] text-[#465743] sm:justify-between lg:px-12">
            <span>Vintage Jackets</span>
            <span className="text-[#792f3b]">✦</span>
            <span>Sport Tees & Polos</span>
            <span className="text-[#792f3b]">✦</span>
            <span>Everyday Sportswear</span>
          </div>
        </Reveal>
      </div>

      {/* ================================= */}
      {/* THE LATEST DROP */}
      {/* ================================= */}

      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-12">
        <div className="mb-9 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <p className="mb-3 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
              FOOTBALL VINTAGE / NEW DROPS
            </p>

            <h2 className="font-serif text-4xl font-bold tracking-tight md:text-5xl">
              The latest <span className="italic text-[#792f3b]">drop.</span>
            </h2>

            <p className="mt-4 text-sm text-[#68635c]">
              Áo khoác, áo phông và polo mang tinh thần thể thao cổ điển.
            </p>
          </Reveal>

          {/* BỘ LỌC MỚI */}
          <Reveal delay={120}>
            <div
              className="flex flex-wrap items-center gap-6"
              role="group"
              aria-label="Lọc sản phẩm"
            >
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeCategory(item.id)}
                  aria-pressed={category === item.id}
                  className={`border-b-2 pb-2 text-xs font-black tracking-[0.04em] transition ${
                    category === item.id
                      ? "border-[#792f3b] text-[#792f3b]"
                      : "border-transparent text-[#68635c] hover:text-[#792f3b]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        {/* LOADING */}
        {loading && (
          <p className="py-14 text-center text-[#68635c]">
            Đang tải bộ sưu tập...
          </p>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div
            role="alert"
            className="border border-[#792f3b]/30 bg-[#792f3b]/5 p-6 text-[#792f3b]"
          >
            {error}
          </div>
        )}

        {/* CHƯA CÓ SẢN PHẨM */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="border border-[#d9d0c0] bg-[#fffdf9] px-6 py-16 text-center">
            <p className="mb-3 text-[10px] font-black tracking-[0.2em] text-[#792f3b]">
              FOOTBALL VINTAGE
            </p>

            <h3 className="font-serif text-3xl font-bold italic">
              Collection coming soon.
            </h3>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-[#68635c]">
              Những thiết kế áo khoác, áo phông và polo mới sẽ được cập nhật tại
              đây.
            </p>

            {category !== "all" && (
              <button
                type="button"
                onClick={() => changeCategory("all")}
                className="mt-6 border border-[#792f3b] px-6 py-3 text-xs font-bold text-[#792f3b] hover:bg-[#792f3b] hover:text-white"
              >
                XEM TẤT CẢ
              </button>
            )}
          </div>
        )}

        {/* ================================= */}
        {/* PRODUCT CAROUSEL */}
        {/* ================================= */}

        {!loading && !error && filteredProducts.length > 0 && (
          <div
            onMouseEnter={() => setPauseProducts(true)}
            onMouseLeave={() => setPauseProducts(false)}
            onFocusCapture={() => setPauseProducts(true)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setPauseProducts(false);
              }
            }}
          >
            {/* KHUNG TRƯỢT NGANG */}
            <div
              ref={productViewportRef}
              className="overflow-hidden"
              aria-label="Sản phẩm Football Vintage"
            >
              <div className="flex items-stretch">
                {filteredProducts.map((product, index) => (
                  <div
                    key={product.productId}
                    data-product-slide
                    className="w-full shrink-0 px-2 sm:w-1/2 lg:w-1/4"
                  >
                    <Reveal className="h-full" delay={Math.min(index, 3) * 80}>
                      <ProductCard product={product} />
                    </Reveal>
                  </div>
                ))}
              </div>
            </div>

            {/* MŨI TÊN VÀ THANH VỊ TRÍ */}
            {maxProductIndex > 0 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-5">
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={previousProduct}
                    aria-label="Sản phẩm trước"
                    className="flex h-11 w-11 items-center justify-center border border-[#d9d0c0] bg-[#fffdf9] text-lg hover:border-[#792f3b] hover:bg-[#792f3b] hover:text-white"
                  >
                    ←
                  </button>

                  <button
                    type="button"
                    onClick={nextProduct}
                    aria-label="Sản phẩm tiếp theo"
                    className="flex h-11 w-11 items-center justify-center border border-[#d9d0c0] bg-[#fffdf9] text-lg hover:border-[#792f3b] hover:bg-[#792f3b] hover:text-white"
                  >
                    →
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-black text-[#792f3b]">
                    {String(safeProductIndex + 1).padStart(2, "0")}
                  </span>

                  <div className="h-[3px] w-28 overflow-hidden bg-[#d9d0c0] sm:w-40">
                    <div
                      className="h-full bg-[#792f3b] transition-all duration-500"
                      style={{
                        width: `${
                          ((safeProductIndex + 1) / (maxProductIndex + 1)) * 100
                        }%`,
                      }}
                    />
                  </div>

                  <span className="text-xs text-[#857d73]">
                    {String(maxProductIndex + 1).padStart(2, "0")}
                  </span>
                </div>

                <span className="text-xs text-[#68635c]">
                  {safeProductIndex + 1}–
                  {Math.min(
                    safeProductIndex + visibleCount,
                    filteredProducts.length,
                  )}{" "}
                  / {filteredProducts.length} sản phẩm
                </span>
              </div>
            )}
          </div>
        )}

        <Reveal className="mt-12 text-center" delay={100}>
          <Link
            to="/products"
            className="inline-flex items-center gap-5 border border-[#792f3b] px-8 py-4 text-xs font-black uppercase tracking-[0.1em] text-[#792f3b] transition hover:bg-[#792f3b] hover:text-white"
          >
            SHOP ALL PRODUCTS
            <span>→</span>
          </Link>
        </Reveal>
      </section>

      {/* ================================= */}
      {/* HERITAGE STATEMENT */}
      {/* ================================= */}

      <section className="border-t border-[#d9d0c0] bg-[#ebe5da] px-6 py-16 text-center">
        <Reveal>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            FOOTBALL × FASHION × HERITAGE
          </p>

          <h2 className="mx-auto mt-5 max-w-[850px] font-serif text-3xl font-bold italic leading-tight sm:text-5xl">
            Beyond the pitch.
            <br />
            Beyond the game.
          </h2>

          <p className="mx-auto mt-6 max-w-[600px] text-sm leading-7 text-[#68635c]">
            Những thiết kế thể thao mang cảm hứng vintage, dành cho phong cách
            hằng ngày. Tinh thần bóng đá vẫn hiện diện, nhưng theo một cách thời
            trang hơn.
          </p>

          <div className="mx-auto mt-8 h-[3px] w-16 bg-[#792f3b]" />
        </Reveal>
      </section>

      {/* ================================= */}
      {/* HIỆU ỨNG */}
      {/* ================================= */}

      <style>{`
        @keyframes fv-slide-progress {
          from { width: 0%; }
          to { width: 100%; }
        }

        .fv-progress {
          width: 0%;
          animation-name: fv-slide-progress;
          animation-timing-function: linear;
          animation-fill-mode: forwards;
        }

        @keyframes fv-slide-fade-up {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .fv-fade-up {
          animation: fv-slide-fade-up 600ms ease-out both;
        }

        /* Reveal không dùng transform trên data-product-slide,
           nên không ảnh hưởng phép tính chiều rộng carousel. */
        .fv-scroll-reveal {
          opacity: 0;
          transform: translate3d(0, 18px, 0);
          transition:
            opacity 650ms cubic-bezier(0.22, 1, 0.36, 1),
            transform 650ms cubic-bezier(0.22, 1, 0.36, 1);
          transition-delay: var(--fv-reveal-delay, 0ms);
        }

        .fv-scroll-reveal-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }

        @media (prefers-reduced-motion: reduce) {
          .fv-scroll-reveal {
            opacity: 1;
            transform: none;
            transition: none;
          }

          .fv-fade-up {
            animation: none;
          }

          .fv-progress {
            animation: none;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

export default Home;
