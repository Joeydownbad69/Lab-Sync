"use client";

import { useState } from "react";
import { borrowItem, returnItem } from "@/lib/api";

export default function TransactionsPage() {
  const [activeTab, setActiveTab] = useState<"borrow" | "return">("borrow");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  
  const borrowForm = { user_id: "", component_id: "", due_date: new Date().toISOString().slice(0, 16) };
  const [borrowData, setBorrowData] = useState(borrowForm);
  const [returnId, setReturnId] = useState("");

  async function handleBorrow(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await borrowItem(borrowData);
      setResult(`Borrowed successfully! Transaction ID: ${res.id}`);
      setBorrowData(borrowForm);
    } catch (err: any) {
      setResult(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleReturn(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await returnItem(returnId);
      setResult(`Returned successfully! Status: ${res.status}`);
      setReturnId("");
    } catch (err: any) {
      setResult(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>

      <div className="flex space-x-4 border-b">
        {(["borrow", "return"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setResult(null); }}
            className={`pb-3 px-1 font-medium capitalize border-b-2 transition ${activeTab === tab ? "border-primary text-gray-900" : "border-transparent text-gray-500"}`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "borrow" ? (
        <form onSubmit={handleBorrow} className="bg-white p-6 rounded-lg shadow space-y-4">
          <input required placeholder="User ID" value={borrowData.user_id} onChange={(e) => setBorrowData({ ...borrowData, user_id: e.target.value })} className="w-full p-2 border rounded" />
          <input required placeholder="Component ID" value={borrowData.component_id} onChange={(e) => setBorrowData({ ...borrowData, component_id: e.target.value })} className="w-full p-2 border rounded" />
          <input required type="datetime-local" value={borrowData.due_date} onChange={(e) => setBorrowData({ ...borrowData, due_date: e.target.value })} className="w-full p-2 border rounded" />
          <button disabled={loading} className="w-full bg-primary text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50">
            {loading ? "Processing..." : "Process Borrow"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleReturn} className="bg-white p-6 rounded-lg shadow space-y-4">
          <input required placeholder="Transaction ID" value={returnId} onChange={(e) => setReturnId(e.target.value)} className="w-full p-2 border rounded" />
          <button disabled={loading} className="w-full bg-accent text-white py-2 rounded hover:bg-green-700 disabled:opacity-50">
            {loading ? "Processing..." : "Process Return"}
          </button>
        </form>
      )}

      {result && (
        <div className={`p-4 rounded-lg ${result.startsWith("Error") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
          {result}
        </div>
      )}
    </div>
  );
}
