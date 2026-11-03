
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { BRAND } from "../config/brand";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
  });

  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  const handleRegister = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const password = form.password;

    if (!fullName || !email || !password || !phone) {
      setError("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    if (fullName.length < 2) {
      setError("Họ tên phải có ít nhất 2 ký tự.");
      return;
    }

    if (password.length < 8) {
      setError("Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    if (!/^0\d{9}$/.test(phone)) {
      setError(
        "Số điện thoại phải có 10 chữ số và bắt đầu bằng 0."
      );
      return;
    }

    try {
      setLoading(true);

      await api.post("/api/auth/register", {
        fullName,
        email,
        password,
        phone,
      });

      navigate("/login", {
        replace: true,
        state: {
          registerSuccess: true,
        },
      });
    } catch (err) {
      console.error("Lỗi đăng ký:", err);

      const status = err.response?.status;
      const data = err.response?.data;

      const backendMessage =
        typeof data === "string"
          ? data
          : typeof data?.message === "string"
            ? data.message
            : typeof data?.error === "string"
              ? data.error
              : "";

      if (status === 409) {
        setError(
          backendMessage || "Email này đã được đăng ký."
        );
      } else if (status === 400) {
        setError(
          backendMessage ||
          "Thông tin đăng ký không hợp lệ."
        );
      } else if (status === 403) {
        setError(
          "Backend từ chối yêu cầu đăng ký."
        );
      } else if (status === 500) {
        setError(
          backendMessage ||
          "Backend gặp lỗi khi tạo tài khoản."
        );
      } else if (!err.response) {
        setError(
          "Không thể kết nối Backend tại localhost:8080."
        );
      } else {
        setError(
          backendMessage ||
          `Đăng ký thất bại (HTTP ${status}).`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-[#d9d0c0] bg-[#fffdf9] " +
    "px-4 py-4 text-[#1c1b19] placeholder:text-[#999188] " +
    "outline-none transition focus:border-[#792f3b]";

  return (
    <main className="min-h-[85vh] bg-[#f7f4ed] px-4 py-16 text-[#1c1b19]">
      <div className="mx-auto w-full max-w-[540px] border border-[#d9d0c0] bg-[#fdfbf7] p-7 shadow-[0_18px_55px_rgba(40,30,20,0.06)] sm:p-11">

        <div className="mb-9 text-center">
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            Join the Culture / {BRAND.subtitle}
          </p>

          <h1 className="font-serif text-5xl font-bold tracking-tight">
            Join the club.
          </h1>

          <p className="mt-4 text-sm text-[#68635c]">
            Tạo tài khoản {BRAND.name} để khám phá
            áo bóng đá và thời trang vintage.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 border border-[#792f3b]/30 bg-[#792f3b]/10 p-4 text-sm text-[#792f3b]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-5">

          <div>
            <label
              htmlFor="register-name"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Họ và tên
            </label>

            <input
              id="register-name"
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Nhập họ và tên"
              autoComplete="name"
              minLength={2}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Email
            </label>

            <input
              id="register-email"
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="example@gmail.com"
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="register-phone"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Số điện thoại
            </label>

            <input
              id="register-phone"
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="09xxxxxxxx"
              autoComplete="tel"
              inputMode="numeric"
              maxLength={10}
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Mật khẩu
            </label>

            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Ít nhất 8 ký tự"
                autoComplete="new-password"
                minLength={8}
                required
                className={`${inputClass} pr-20`}
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword((value) => !value)
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#792f3b]"
              >
                {showPassword ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="register-confirm"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Xác nhận mật khẩu
            </label>

            <input
              id="register-confirm"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setError("");
              }}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              required
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#792f3b] px-6 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:bg-[#5f202e] disabled:opacity-50"
          >
            {loading ? "Đang đăng ký..." : "Tạo tài khoản →"}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-[#68635c]">
          Đã có tài khoản?{" "}
          <Link
            to="/login"
            className="font-bold text-[#792f3b] hover:underline"
          >
            Đăng nhập ngay
          </Link>
        </p>

        <div className="mt-9 border-t border-[#d9d0c0] pt-5 text-center">
          <p className="font-serif text-sm italic text-[#792f3b]">
            {BRAND.tagline}
          </p>
        </div>

      </div>
    </main>
  );
}

export default Register;
