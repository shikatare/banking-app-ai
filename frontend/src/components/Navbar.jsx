import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, account, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const availableBalance =
    account?.availableBalance ??
    (account?.availableBalancePaise != null ? account.availableBalancePaise / 100 : null);

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-sm">
                <span className="text-white font-bold text-sm">C</span>
              </div>
              <span className="font-semibold text-gray-900 hidden sm:inline">ChequeAI</span>
            </div>

            <div className="flex items-center gap-1">
              <NavLink
                to="/dashboard"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-100"
                  }`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/history"
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:bg-gray-100"
                  }`
                }
              >
                History
              </NavLink>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {availableBalance != null && (
              <div className="hidden md:block text-right px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100">
                <p className="text-[10px] uppercase tracking-wide text-gray-500">Available</p>
                <p className="text-sm font-semibold text-gray-900">
                  ₹{Number(availableBalance).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-700 font-medium text-sm">
                  {user?.name?.[0]?.toUpperCase() || "?"}
                </span>
              </div>
              <span className="text-sm text-gray-700 hidden sm:inline max-w-[120px] truncate">
                {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm text-gray-500 hover:text-red-600 transition-colors ml-1"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
