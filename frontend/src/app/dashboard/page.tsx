"use client";
import React, { useEffect, useState } from 'react'
import { getComponents } from '../../lib/api'

export default function DashboardPage() {
  const [components, setComponents] = useState([])
  useEffect(() => {
    getComponents().then(setComponents).catch(() => {})
  }, [])
  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="text-sm text-gray-600">Welcome to LabSync. This is a minimal authenticated UI.</p>
      <ul>
        {components.map((c: any) => (
          <li key={c.id}>{c.name} - {c.location} - {c.quantity_available} available</li>
        ))}
      </ul>
    </div>
  )
}
