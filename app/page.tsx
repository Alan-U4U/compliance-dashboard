import { supabase } from "@/lib/supabase"
import { AddWorkerModal } from "@/components/AddWorkerModal"
import { TestEmailButton } from "@/components/TestEmailButton"
import { DashboardTable } from "@/components/DashboardTable"
import { UpcomingExpirations } from "@/components/UpcomingExpirations"
import { ComplianceChart } from "@/components/ComplianceChart"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, AlertTriangle, XCircle, Users, ShieldCheck } from "lucide-react"
import { Sidebar } from "@/components/Sidebar"

// Helper function to determine traffic-light status for the top-level KPI counts
function calculateStatus(expirationDate: string) {
  const daysUntil = Math.ceil(
    (new Date(expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
  )
  if (daysUntil < 0) return "red"
  if (daysUntil <= 30) return "yellow"
  return "green"
}

export default async function Dashboard() {
  // 1. Fetch the active certificates
  const { data: records, error } = await supabase
    .from("worker_certificates")
    .select(`
      id,
      worker_id,
      certificate_type_id,
      expiration_date,
      workers ( name, email, phone_number ),
      certificate_types ( name )
    `)
    .order("expiration_date", { ascending: true })

  // 2. Fetch the total count of ALL workers in the directory
  const { count: workerCount } = await supabase
    .from("workers")
    .select("*", { count: "exact", head: true })

  if (error) console.error("Error fetching data:", error.message)

  // Calculate dynamic KPIs for the summary cards
  const totalTracked = workerCount || 0 // <--- Now counts all employees!
  const expiredCount = records?.filter((r) => calculateStatus(r.expiration_date) === "red").length || 0
  const expiringSoonCount = records?.filter((r) => calculateStatus(r.expiration_date) === "yellow").length || 0
  const clearedCount = records?.filter((r) => calculateStatus(r.expiration_date) === "green").length || 0

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans">
      {/* 1. The Fixed Sidebar */}
      <Sidebar />

      {/* 2. The Main Content Area */}
      <main className="flex-1 p-8 overflow-hidden">
        
        {/* Top Header Row */}
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
              <ShieldCheck className="h-6 w-6 text-yellow-500" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Compliance Overview</h1>
              <p className="text-sm text-slate-500 mt-1">Manage and track field worker certifications in one place.</p>
            </div>
          </div>

          {/* Grouped Action Buttons */}
          <div className="flex items-center gap-4">
            <TestEmailButton />
            <AddWorkerModal />
          </div>
        </header>

        {/* KPI Summary Cards */}
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4 mb-8">
          <Card className="shadow-sm border-slate-200 rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Total Tracked</CardTitle>
              <Users className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{totalTracked}</div>
              <p className="text-xs text-slate-500 mt-1">All workers</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200 rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Cleared for Dispatch</CardTitle>
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{clearedCount}</div>
              <p className="text-xs text-slate-500 mt-1">Up to date</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-slate-200 rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Expiring &lt; 30 Days</CardTitle>
              <AlertTriangle className="h-5 w-5 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-slate-900">{expiringSoonCount}</div>
              <p className="text-xs text-slate-500 mt-1">Needs attention</p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-red-100 bg-red-50/50 rounded-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-red-600">Action Required</CardTitle>
              <XCircle className="h-5 w-5 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-700">{expiredCount}</div>
              <p className="text-xs text-red-600/80 mt-1">Expired</p>
            </CardContent>
          </Card>
        </div>

        {/* Split Grid: Table on Left, Widgets on Right */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 items-start">
          
          {/* Left Side: Active Certifications Table */}
          <div className="xl:col-span-2">
            <DashboardTable initialRecords={records || []} />
          </div>

          {/* Right Side: Upcoming Expirations & Status Chart */}
          <div className="space-y-6 xl:col-span-1">
            <UpcomingExpirations records={records || []} />
            <ComplianceChart records={records || []} />
          </div>

        </div>
      </main>
    </div>
  )
}