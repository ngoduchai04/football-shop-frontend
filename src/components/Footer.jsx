
import { Link } from "react-router-dom";
import { BRAND } from "../config/brand";

const collections = [
  {
    label: "All Jerseys",
    to: "/products",
  },
  {
    label: "Club Jerseys",
    to: "/products?category=clubs",
  },
  {
    label: "National Teams",
    to: "/products?category=national",
  },
  {
    label: "New Arrivals",
    to: "/products?sort=newest",
  },
];

function Footer() {
  return (
    <footer className="border-t border-[#d9d0c0] bg-[#f7f4ed] text-[#1c1b19]">
      {/* HERITAGE STRIPES */}
      <div className="flex h-[5px]">
        <div className="w-1/3 bg-[#792f3b]" />
        <div className="w-1/3 bg-[#d9d0c0]" />
        <div className="w-1/3 bg-[#465743]" />
      </div>

      <div className="mx-auto max-w-[1440px] px-6 pb-8 pt-16 lg:px-12">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">

          {/* THƯƠNG HIỆU */}
          <div>
            <Link to="/" className="inline-block">
              <span className="font-serif text-3xl font-bold tracking-tight">
                FOOTBALL
              </span>

              <span className="block font-serif text-3xl font-bold italic text-[#792f3b]">
                VINTAGE.
              </span>
            </Link>

            <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.25em] text-[#792f3b]">
              HERITAGE SPORTSWEAR / EST. 2026
            </p>

            <p className="mt-7 max-w-xs text-sm leading-7 text-[#68635c]">
              Áo bóng đá không chỉ dành cho sân cỏ.
              Khám phá phong cách kết hợp giữa
              văn hóa bóng đá cổ điển và thời trang
              đường phố hiện đại.
            </p>

            <p className="mt-6 font-serif text-lg italic text-[#792f3b]">
              {BRAND.tagline}
            </p>
          </div>

          {/* MUA SẮM */}
          <div>
            <h3 className="mb-7 text-xs font-black uppercase tracking-[0.16em] text-[#792f3b]">
              Collections
            </h3>

            <div className="flex flex-col gap-4">
              {collections.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="w-fit text-sm text-[#4b4741] transition hover:text-[#792f3b]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          {/* TÀI KHOẢN */}
          <div>
            <h3 className="mb-7 text-xs font-black uppercase tracking-[0.16em] text-[#792f3b]">
              Your Account
            </h3>

            <div className="flex flex-col gap-4">
              <Link
                to="/login"
                className="w-fit text-sm text-[#4b4741] hover:text-[#792f3b]"
              >
                Đăng nhập
              </Link>

              <Link
                to="/register"
                className="w-fit text-sm text-[#4b4741] hover:text-[#792f3b]"
              >
                Đăng ký tài khoản
              </Link>

              <Link
                to="/orders"
                className="w-fit text-sm text-[#4b4741] hover:text-[#792f3b]"
              >
                Đơn hàng của tôi
              </Link>

              <Link
                to="/cart"
                className="w-fit text-sm text-[#4b4741] hover:text-[#792f3b]"
              >
                Giỏ hàng
              </Link>
            </div>
          </div>

          {/* GIỚI THIỆU */}
          <div>
            <h3 className="mb-7 text-xs font-black uppercase tracking-[0.16em] text-[#792f3b]">
              The Culture
            </h3>

            <p className="text-sm leading-7 text-[#68635c]">
              Football Heritage.
              <br />
              Vintage Aesthetics.
              <br />
              Everyday Streetwear.
            </p>

            <div className="mt-7 border-l-[3px] border-[#792f3b] pl-4">
              <p className="text-xs font-black uppercase tracking-[0.1em]">
                Matchday / Everyday
              </p>

              <p className="mt-2 text-xs text-[#68635c]">
                Made for football culture.
              </p>
            </div>
          </div>
        </div>

        {/* FOOTER BOTTOM */}
        <div className="mt-16 flex flex-col justify-between gap-5 border-t border-[#d9d0c0] pt-7 sm:flex-row sm:items-center">
          <p className="text-xs text-[#777168]">
            © {new Date().getFullYear()} {BRAND.fullName}.
            All rights reserved.
          </p>

          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#792f3b]">
            Football × Fashion × Heritage
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
