import { supabase } from "@/lib/supabase"
import { Sidebar } from "@/components/Sidebar"
import { Users } from "lucide-react"
import { WorkersTable } from "@/components/WorkersTable"

export default async function WorkersPage() {
  // Fetch workers
  const { data: workers, error: workersError } = await supabase
    .from("workers")
    .select("*")
    .order("name", { ascending: true })

  // Fetch certificate types for the dropdown
  const { data: certTypes, error: certError } = await supabase
    .from("certificate_types")
    .select("id, name")
    .order("name", { ascending: true })

  if (workersError || certError) {
    console.error("Error fetching data")
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans">
      <Sidebar />

      <main className="flex-1 p-8 overflow-hidden">
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
              <Users className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Workers Directory</h1>
              <p className="text-sm text-slate-500 mt-1">Manage employee profiles and assign certifications.</p>
            </div>
          </div>
        </header>

        {/* Pass both datasets into the table! */}
        <WorkersTable 
          initialWorkers={workers || []} 
          certificateTypes={certTypes || []} 
        />
      </main>
    </div>
  )
}