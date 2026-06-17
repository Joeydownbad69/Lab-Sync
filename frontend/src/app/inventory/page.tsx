"use client";

import { useEffect, useState } from "react";
import { getComponents, createComponent, Component } from "@/lib/api";

export default function InventoryPage() {
  const [components, setComponents] = useState<Component[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ id: "", name: "", location: "", qty: 1 });

  useEffect(() => {
    loadComponents();
  }, []);

  async function loadComponents() {
    try {
      const data = await getComponents();
      setComponents(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createComponent(form);
      setShowForm(false);
      setForm({ id: "", name: "", location: "", qty: 1 });
      await loadComponents();
    } catch (err) {
      alert("Failed to create component");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Inventory</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
        >
          {showForm ? "Cancel" : "Add Component"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white p-6 rounded-lg shadow space-y-4 max-w-lg">
          <h2 className="text-xl font-semibold">New Component</h2>
          <input required placeholder="ID (optional)" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} className="w-full p-2 border rounded" />
          <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2 border rounded" />
          <input required placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full p-2 border rounded" />
          <input required type="number" min="1" placeholder="Quantity" value={form.qty} onChange={(e) => setForm({ ...form, qty: Number(e.target.value) })} className="w-full p-2 border rounded" />
          <button type="submit" className="w-full bg-accent text-white py-2 rounded hover:bg-green-700">Create</button>
        </form>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading inventory...</div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Component</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Location</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Available</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">QR Code</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {components.map((c) => (
                <tr key={c.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{c.name}</div>
                    <div className="text-sm text-gray-500">{c.id}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-500">{c.location}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-sm font-medium ${c.quantity_available > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                      {c.quantity_available} / {c.quantity_total}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">{c.qr_code_value}</td>
                </tr>
              ))}
              {components.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-500">No components found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
