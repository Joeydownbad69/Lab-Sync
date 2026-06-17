"use client";

import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center -mt-16">
      <div className="text-center space-y-4 mb-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
          Laboratory Management Simplified
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-gray-900 sm:text-6xl">
          Welcome to <span className="text-indigo-600">LabSync</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto">
          Choose your role to get started with component tracking, equipment scheduling, and lab inventory management.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl px-4 animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
        {/* Student Entry */}
        <Link href="/login?role=student" className="group">
          <div className="h-full p-8 rounded-3xl bg-white border border-gray-100 shadow-xl shadow-gray-200/50 hover:shadow-2xl hover:border-indigo-200 hover:-translate-y-2 transition-all duration-300 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-emerald-50 rounded-2xl flex items-center justify-center text-4xl mb-6 group-hover:scale-110 transition-transform">
              🎓
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Student Portal</h2>
            <p className="text-gray-500 mb-8">
              Borrow components, check equipment availability, and view your upcoming lab schedules.
            </p>
            <div className="mt-auto w-full py-3 bg-emerald-50 text-emerald-700 font-bold rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              Enter as Student
            </div>
          </div>
        </Link>

        {/* Staff Entry */}
        <Link href="/login?role=staff" className="group">
          <div className="h-full p-8 rounded-3xl bg-white border border-gray-100 shadow-xl shadow-gray-200/50 hover:shadow-2xl hover:border-indigo-200 hover:-translate-y-2 transition-all duration-300 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-indigo-50 rounded-2xl flex items-center justify-center text-4xl mb-6 group-hover:scale-110 transition-transform">
              👨‍🏫
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Staff Portal</h2>
            <p className="text-gray-500 mb-8">
              Manage inventory, approve borrow requests, and oversee laboratory operations.
            </p>
            <div className="mt-auto w-full py-3 bg-indigo-50 text-indigo-700 font-bold rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              Enter as Staff
            </div>
          </div>
        </Link>
      </div>

      <div className="mt-16 text-gray-400 text-sm">
        Authorized access only. Need help? <Link href="/contact" className="text-indigo-500 font-medium hover:underline">Contact Lab Admin</Link>
      </div>
    </div>
  );
}
