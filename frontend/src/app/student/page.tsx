"use client";

import { useEffect, useState } from "react";
import { getComponents, getSchedules, Component, Schedule } from "@/lib/api";
import Link from "next/link";

export default function StudentDashboard() {
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getComponents()
      .then(setComponents)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
          Student <span className="text-emerald-600">Portal</span>
        </h1>
        <p className="text-lg text-gray-500 max-w-2xl">
          Browse available lab components, check stock levels, and request items for your projects.
        </p>
      </header>
      
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium">Loading inventory...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {components.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all p-6 flex flex-col group">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                  🧩
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  c.quantityAvailable > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                }`}>
                  {c.quantityAvailable > 0 ? `${c.quantityAvailable} Available` : "Out of Stock"}
                </span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">{c.name}</h3>
              <p className="text-sm text-gray-500 mb-6 flex items-center gap-1">
                📍 {c.location || "Main Lab"}
              </p>
              <button 
                disabled={c.quantityAvailable === 0}
                className="mt-auto w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors disabled:bg-gray-200 disabled:cursor-not-allowed"
              >
                Request to Borrow
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
