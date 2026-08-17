"use client"

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts"
import { RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"

export function ComplianceChart({ records }: { records: any[] }) {
  const [mounted, setMounted] = useState(false)
  const [lastUpdated, setLastUpdated] = useState("")

  // Ensure chart only renders on client to prevent hydration mismatch with the date
  useEffect(() => {
    setMounted(true)
    setLastUpdated(
      new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    )
  }, [])

  const getDaysUntil = (dateString: string) => {
    return Math.ceil(
      (new Date(dateString).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
    )
  }

  let cleared = 0
  let expiring = 0
  let expired = 0

  records?.forEach((r) => {
    const days = getDaysUntil(r.expiration_date)
    if (days < 0) expired++
    else if (days <= 30) expiring++
    else cleared++
  })

  const total = records?.length || 0
  const complianceRate = total === 0 ? 0 : Math.round((cleared / total) * 100)

  const data = [
    { name: "Cleared", value: cleared, color: "#22c55e" },       
    { name: "Expiring Soon", value: expiring, color: "#eab308" }, 
    { name: "Expired", value: expired, color: "#ef4444" },        
  ]

  if (!mounted) return <div className="min-h-75" /> // Placeholder while loading

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col h-full min-h-75">
      <h3 className="font-bold text-slate-900 mb-10">Compliance Status</h3>

      <div className="flex-1 flex items-center justify-between">
        
        {/* Left Side: Donut Chart */}
        <div className="relative w-32 h-32 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                innerRadius={45}
                outerRadius={60}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          
          {/* Centered Percentage Text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
            <span className="text-xl font-bold text-slate-900">{complianceRate}%</span>
            <span className="text-[10px] text-slate-500 font-medium">Compliant</span>
          </div>
        </div>

        {/* Right Side: Custom Legend */}
        <div className="flex flex-col gap-3 ml-4">
          {data.map((item) => (
            <div key={item.name} className="flex items-center gap-2 text-sm">
              <span 
                className="w-2.5 h-2.5 rounded-full shrink-0" 
                style={{ backgroundColor: item.color }} 
              />
              <span className="text-slate-600">{item.name}</span>
              <span className="text-slate-900 font-medium ml-auto">({item.value})</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-sm">
            <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-slate-300" />
            <span className="text-slate-600">N/A</span>
            <span className="text-slate-900 font-medium ml-auto">(0)</span>
          </div>
        </div>

      </div>

      {/* Footer: Last Updated */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-400">
        <span>Last updated: {lastUpdated}</span>
        <RefreshCw className="h-3 w-3 cursor-pointer hover:text-slate-600 transition-colors" />
      </div>
    </div>
  )
}