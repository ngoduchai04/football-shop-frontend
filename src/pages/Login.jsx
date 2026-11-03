
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import { BRAND } from "../config/brand";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const registerSuccess =
    location.state?.registerSuccess === true;

  const handleLogin = async (event) => {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const response = await api.post("/api/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const data = response.data;

      const token =
        data?.token ??
        data?.accessToken ??
        data?.jwt ??
        data?.data?.token ??
        data?.data?.accessToken;

      if (!token || typeof token !== "string") {
        throw new Error("Backend chưa trả về JWT hợp lệ.");
      }

      sessionStorage.setItem("footballshop_token", token);

      const account =
        data?.user ??
        data?.data?.user ??
        data;

      const accountInfo = {
        userId: account?.userId ?? account?.id ?? null,
        fullName:
          account?.fullName ??
          account?.name ??
          account?.username ??
          "",
        email:
          account?.email ??
          email.trim().toLowerCase(),
        role:
          account?.role ??
          account?.roleName ??
          "",
      };

      sessionStorage.setItem(
        "footballshop_user",
        JSON.stringify(accountInfo)
      );

      window.dispatchEvent(
        new Event("footballshop-auth-change")
      );

      navigate("/", { replace: true });
    } catch (err) {
      console.error("Đăng nhập thất bại:", err);

      const status = err.response?.status;
      const data = err.response?.data;

      const message =
        typeof data === "string"
          ? data
          : data?.message ?? data?.error ?? "";

      if (status === 400 || status === 401) {
        setError(
          typeof message === "string" && message
            ? message
            : "Email hoặc mật khẩu không chính xác."
        );
      } else if (status === 403) {
        setError(
          "Tài khoản bị khóa hoặc không được phép đăng nhập."
        );
      } else if (!err.response) {
        setError(
          err.message?.includes("JWT")
            ? err.message
            : "Không thể kết nối đến Backend."
        );
      } else {
        setError(
          typeof message === "string" && message
            ? message
            : "Đăng nhập thất bại. Vui lòng thử lại."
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
    <main className="flex min-h-[80vh] items-center justify-center bg-[#f7f4ed] px-4 py-16 text-[#1c1b19]">
      <div className="w-full max-w-[510px] border border-[#d9d0c0] bg-[#fdfbf7] p-7 shadow-[0_18px_55px_rgba(40,30,20,0.06)] sm:p-11">

        <div className="mb-9 text-center">
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-[#792f3b]">
            {BRAND.subtitle} / Member Access
          </p>

          <h1 className="font-serif text-5xl font-bold tracking-tight">
            Welcome back.
          </h1>

          <p className="mt-4 text-sm text-[#68635c]">
            Đăng nhập để tiếp tục hành trình cùng {BRAND.name}.
          </p>
        </div>

        {registerSuccess && (
          <div
            role="status"
            className="mb-6 border-l-4 border-[#465743] bg-[#e9ede4] p-4 text-sm text-[#465743]"
          >
            <p className="font-bold">
              ✓ Đăng ký tài khoản thành công!
            </p>
            <p className="mt-1">
              Hãy sử dụng email và mật khẩu vừa tạo để đăng nhập.
            </p>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 border border-[#792f3b]/30 bg-[#792f3b]/10 p-4 text-sm text-[#792f3b]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label
              htmlFor="login-email"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Email
            </label>

            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="example@gmail.com"
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-2 block text-xs font-bold uppercase tracking-wider"
            >
              Mật khẩu
            </label>

            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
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

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#792f3b] px-6 py-4 text-sm font-black uppercase tracking-wider text-white transition hover:bg-[#5f202e] disabled:opacity-50"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập →"}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-[#68635c]">
          Chưa có tài khoản?{" "}
          <Link
            to="/register"
            className="font-bold text-[#792f3b] hover:underline"
          >
            Tham gia {BRAND.name}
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

export default Login;
