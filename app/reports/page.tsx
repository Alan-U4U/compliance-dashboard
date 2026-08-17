import { supabase } from "@/lib/supabase"
import { Sidebar } from "@/components/Sidebar"
import { BarChart2 } from "lucide-react"
import { ReportsDashboard } from "@/components/ReportsDashboard"

export default async function ReportsPage() {
  // Fetch all active certificates for analytics processing
  const { data: records, error } = await supabase
    .from("worker_certificates")
    .select(`
      id,
      expiration_date,
      workers ( name ),
      certificate_types ( name )
    `)

  if (error) {
    console.error("Error fetching reports data:", error.message)
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans">
      <Sidebar />

      <main className="flex-1 p-8 overflow-hidden">
        
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
              <BarChart2 className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Compliance Reports & Analytics</h1>
              <p className="text-sm text-slate-500 mt-1">Visual risk metrics and expiration forecasting for executive review.</p>
            </div>
          </div>
        </header>

        <ReportsDashboard initialRecords={records || []} />

      </main>
    </div>
  )
}