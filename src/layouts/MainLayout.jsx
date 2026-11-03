
import { Outlet } from "react-router-dom";

import Header from "../components/Header";
import Footer from "../components/Footer";

function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7f4ed] text-[#1c1b19]">

      {/* HEADER FOOTBALL VINTAGE */}
      <Header />

      {/* NỘI DUNG TRANG */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* FOOTER */}
      <Footer />

    </div>
  );
}

export default MainLayout;
