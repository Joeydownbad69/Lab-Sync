"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getCurrentUser, logout, type User } from "@/lib/api";

const STAFF_NAV = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/inventory", label: "Inventory", icon: "📦" },
  { href: "/transactions", label: "Transactions", icon: "🔄" },
  { href: "/schedule", label: "Schedule", icon: "📅" },
];

const STUDENT_NAV = [
  { href: "/student", label: "Browse Components", icon: "🧩" },
  { href: "/transactions", label: "My Borrows", icon: "🔄" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, []);

  const isPublicPage = ["/landing", "/login", "/signup"].some((p) => pathname.startsWith(p));
  const navLinks = user?.role === "student" ? STUDENT_NAV : STAFF_NAV;

  async function handleLogout() {
    await logout();
    setUser(null);
    router.push("/landing");
  }

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <nav className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-100">
              <span className="text-white font-bold text-lg">L</span>
            </div>
            <Link href="/landing" className="text-xl font-bold tracking-tight text-gray-900 hover:text-indigo-600 transition-colors">
              LabSync
            </Link>
          </div>

          {!isPublicPage && (
            <div className="hidden sm:flex sm:space-x-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`inline-flex items-center px-4 py-2 my-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <span className="mr-2 text-base">{link.icon}</span>
                    {link.label}
                  </Link>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-sm font-semibold text-gray-800 leading-tight">{user.name}</span>
                  <span className="text-xs text-indigo-500 font-bold capitalize">{user.role}</span>
                </div>
                <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs border border-indigo-200">
                  {initials}
                </div>
                <button
                  onClick={handleLogout}
                  className="text-xs font-semibold text-gray-400 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link href="/login" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
