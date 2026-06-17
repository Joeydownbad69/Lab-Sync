"use client";

import { useEffect, useState } from "react";
import { getComponents, getSchedules, Component, Schedule } from "@/lib/api";

export default function Dashboard() {
  const [components, setComponents] = useState<Component[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getComponents(), getSchedules()])
      .then(([comp, sched]) => {
        setComponents(comp);
        setSchedules(sched);
      })
      .finally(() => setLoading(false));
  }, []);

  const availableCount = components.reduce((sum, c) => sum + (c.quantityAvailable || 0), 0);
  const lowStockCount = components.filter((c) => (c.quantityAvailable || 0) <= 2).length;
  const activeSchedules = schedules.filter((s) => s.status === "scheduled").length;

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl">
          Welcome back, <span className="text-indigo-600">Joey</span>
        </h1>
        <p className="text-lg text-gray-500 max-w-2xl">
          Here's what's happening in your lab today. Monitor components, track schedules, and manage inventory at a glance.
        </p>
      </header>
      
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium">Syncing lab data...</p>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatCard 
              title="Total Components" 
              value={availableCount} 
              icon="📦"
              trend="+12% from last week"
              color="indigo" 
            />
            <StatCard 
              title="Low Stock Items" 
              value={lowStockCount} 
              icon="⚠️"
              trend={`${lowStockCount > 0 ? 'Action required' : 'Inventory healthy'}`}
              color={lowStockCount > 0 ? "orange" : "emerald"} 
            />
            <StatCard 
              title="Scheduled Tasks" 
              value={activeSchedules} 
              icon="📅"
              trend="3 starting today"
              color="blue" 
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>🏢</span> Recent Inventory
                </h2>
                <button className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">View All</button>
              </div>
              <div className="flex-1 overflow-auto">
                <ul className="divide-y divide-gray-50">
                  {components.slice(0, 5).map((c) => (
                    <li key={c.id} className="p-6 hover:bg-gray-50 transition-colors group">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <p className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">{c.name}</p>
                          <p className="text-sm text-gray-500 flex items-center gap-1">
                            📍 {c.location || "Main Lab"}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            c.quantityAvailable > 2 
                              ? "bg-emerald-50 text-emerald-700" 
                              : "bg-amber-50 text-amber-700"
                          }`}>
                            {c.quantityAvailable} units
                          </span>
                          <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider font-bold">Stock Level</p>
                        </div>
                      </div>
                    </li>
                  ))}
                  {components.length === 0 && (
                    <li className="p-10 text-center text-gray-500 italic">No components found.</li>
                  )}
                </ul>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-gray-50 flex justify-between items-center bg-gray-50/50">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <span>⏱️</span> Upcoming Schedules
                </h2>
                <button className="text-sm font-semibold text-indigo-600 hover:text-indigo-700">Calendar</button>
              </div>
              <div className="flex-1 overflow-auto">
                <ul className="divide-y divide-gray-50">
                  {schedules.slice(0, 5).map((s) => (
                    <li key={s.id} className="p-6 hover:bg-gray-50 transition-colors">
                      <div className="flex gap-4">
                        <div className="h-12 w-12 rounded-xl bg-indigo-50 flex flex-col items-center justify-center text-indigo-700 shrink-0">
                          <span className="text-[10px] font-bold uppercase">{new Date(s.startTime).toLocaleString('default', { month: 'short' })}</span>
                          <span className="text-lg font-extrabold leading-none">{new Date(s.startTime).getDate()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{s.component?.name ?? `Component #${s.componentId}`}</p>
                          <p className="text-sm text-gray-500 truncate">
                            {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <span className={`self-start px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          s.status === 'scheduled' ? 'bg-blue-50 text-blue-700' : 'bg-gray-50 text-gray-600'
                        }`}>
                          {s.status}
                        </span>
                      </div>
                    </li>
                  ))}
                  {schedules.length === 0 && (
                    <li className="p-10 text-center text-gray-500 italic">No upcoming schedules.</li>
                  )}
                </ul>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: string;
  trend: string;
  color: 'indigo' | 'orange' | 'blue' | 'emerald';
}

function StatCard({ title, value, icon, trend, color }: StatCardProps) {
  const themes = {
    indigo: "from-indigo-500 to-indigo-600 text-white shadow-indigo-100",
    orange: "from-orange-400 to-orange-500 text-white shadow-orange-100",
    blue: "from-blue-500 to-blue-600 text-white shadow-blue-100",
    emerald: "from-emerald-500 to-emerald-600 text-white shadow-emerald-100",
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br ${themes[color]} shadow-lg transition-transform hover:scale-[1.02] duration-300`}>
      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div className="p-2 bg-white/20 rounded-lg backdrop-blur-md">
            <span className="text-xl">{icon}</span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">{trend}</span>
        </div>
        <div>
          <h3 className="text-sm font-medium opacity-90">{title}</h3>
          <p className="text-4xl font-extrabold mt-1">{value}</p>
        </div>
      </div>
      {/* Decorative background element */}
      <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
    </div>
  );
}
