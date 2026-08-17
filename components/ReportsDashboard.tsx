"use client"

import { Card } from "@/components/ui/card"
import { BarChart3, PieChart as PieIcon } from "lucide-react"
import { 
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend 
} from "recharts"

function getStatus(expirationDate: string) {
  const daysUntil = Math.ceil(
    (new Date(expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
  )
  if (daysUntil < 0) return "Expired"
  if (daysUntil <= 30) return "Renew Soon"
  return "Cleared"
}

export function ReportsDashboard({ initialRecords }: { initialRecords: any[] }) {
  
  // 1. Calculate Pie Chart Data (Status Breakdown)
  let clearedCount = 0
  let soonCount = 0
  let expiredCount = 0

  initialRecords.forEach((record) => {
    const status = getStatus(record.expiration_date)
    if (status === "Cleared") clearedCount++
    if (status === "Renew Soon") soonCount++
    if (status === "Expired") expiredCount++
  })

  const pieData = [
    { name: "Cleared", value: clearedCount, color: "#10B981" }, // Emerald
    { name: "Expiring Soon", value: soonCount, color: "#F59E0B" }, // Amber
    { name: "Expired", value: expiredCount, color: "#EF4444" }, // Red
  ].filter(item => item.value > 0) // Only show statuses that have records

  // 2. Calculate Bar Chart Data (Expirations by Month)
  const monthlyDataMap: Record<string, number> = {}

  initialRecords.forEach((record) => {
    const date = new Date(record.expiration_date)
    const monthYear = date.toLocaleString('default', { month: 'short', year: 'numeric' })
    
    monthlyDataMap[monthYear] = (monthlyDataMap[monthYear] || 0) + 1
  })

  const barData = Object.keys(monthlyDataMap).map((month) => ({
    month,
    expiringCerts: monthlyDataMap[month]
  }))

  return (
    <div className="space-y-6">
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* PIE CHART CARD */}
        <Card className="p-6 border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-blue-50 p-2 rounded-lg">
              <PieIcon className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Compliance Status Breakdown</h3>
              <p className="text-xs text-slate-500">Overall distribution of workforce certification health</p>
            </div>
          </div>

          <div className="h-75 w-full flex items-center justify-center">
            {pieData.length === 0 ? (
              <p className="text-slate-400 text-sm">No data available to display.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* BAR CHART CARD */}
        <Card className="p-6 border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-emerald-50 p-2 rounded-lg">
              <BarChart3 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Expiration Timeline Forecast</h3>
              <p className="text-xs text-slate-500">Volume of certificates expiring per month</p>
            </div>
          </div>

          <div className="h-75 w-full flex items-center justify-center">
            {barData.length === 0 ? (
              <p className="text-slate-400 text-sm">No data available to display.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
                  <YAxis stroke="#64748B" fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="expiringCerts" fill="#14305E" radius={[4, 4, 0, 0]} name="Expiring Certs" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

      </div>
    </div>
  )
}