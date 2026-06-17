"use client";

import { useEffect, useState } from "react";
import { getSchedules, createSchedule, Schedule } from "@/lib/api";

export default function SchedulePage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ component_id: "", start_time: "", end_time: "" });
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => { loadSchedules(); }, []);

  async function loadSchedules() {
    try {
      const data = await getSchedules();
      setSchedules(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      await createSchedule(formData);
      setShowForm(false);
      setFormData({ component_id: "", start_time: "", end_time: "" });
      await loadSchedules();
      setResult("Schedule created successfully!");
    } catch (err: any) {
      setResult(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Schedule</h1>
        <button onClick={() => setShowForm(!showForm)} className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          {showForm ? "Cancel" : "Add Schedule"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-lg shadow space-y-4 max-w-lg">
          <h2 className="text-xl font-semibold">New Schedule</h2>
          <input required placeholder="Component ID" value={formData.component_id} onChange={(e) => setFormData({ ...formData, component_id: e.target.value })} className="w-full p-2 border rounded" />
          <input required type="datetime-local" value={formData.start_time} onChange={(e) => setFormData({ ...formData, start_time: e.target.value })} className="w-full p-2 border rounded" />
          <input required type="datetime-local" value={formData.end_time} onChange={(e) => setFormData({ ...formData, end_time: e.target.value })} className="w-full p-2 border rounded" />
          <button type="submit" disabled={loading} className="w-full bg-accent text-white py-2 rounded hover:bg-green-700 disabled:opacity-50">Create</button>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading schedules...</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Component ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Start</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">End</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {schedules.map((s) => (
                <tr key={s.id}>
                  <td className="px-6 py-4 whitespace-nowrap font-medium">{s.component_id}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">{new Date(s.start_time).toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">{new Date(s.end_time).toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-sm font-medium ${s.status === "scheduled" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800"}`}>
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
              {schedules.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No schedules found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <div className={`p-4 rounded-lg ${result.startsWith("Error") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
          {result}
        </div>
      )}
    </div>
  );
}
