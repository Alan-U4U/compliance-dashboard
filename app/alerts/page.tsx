import { supabase } from "@/lib/supabase"
import { Sidebar } from "@/components/Sidebar"
import { Bell } from "lucide-react"
import { AlertsDashboard } from "@/components/AlertsDashboard"

export default async function AlertsPage() {
  // Fetch active certificates along with worker names and certificate types
  const { data: records, error } = await supabase
    .from("worker_certificates")
    .select(`
      id,
      expiration_date,
      workers ( name, email, phone_number ),
      certificate_types ( name )
    `)
    .order("expiration_date", { ascending: true })

  if (error) {
    console.error("Error fetching alerts data:", error.message)
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans">
      <Sidebar />

      <main className="flex-1 p-8 overflow-hidden">
        
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
              <Bell className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Notification System</h1>
              <p className="text-sm text-slate-500 mt-1">Review the automated SMS and Email schedule triggered by your Supabase cron job.</p>
            </div>
          </div>
        </header>

        <AlertsDashboard initialRecords={records || []} />

      </main>
    </div>
  )
}