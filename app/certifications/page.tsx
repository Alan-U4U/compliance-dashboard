import { supabase } from "@/lib/supabase"
import { Sidebar } from "@/components/Sidebar"
import { Award } from "lucide-react"
import { CertificationsTable } from "@/components/CertificationsTable"

export default async function CertificationsPage() {
  // Fetch all certificate types AND their associated worker certificates to calculate health
  const { data: certs, error } = await supabase
    .from("certificate_types")
    .select(`
      *,
      worker_certificates (
        id,
        expiration_date
      )
    `)
    .order("name", { ascending: true })

  if (error) {
    console.error("Error fetching certifications:", error.message)
  }

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans">
      <Sidebar />

      <main className="flex-1 p-8 overflow-hidden">
        
        <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
              <Award className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Certifications Directory</h1>
              <p className="text-sm text-slate-500 mt-1">Manage certificate types, track active holders, and monitor compliance health.</p>
            </div>
          </div>
        </header>

        <CertificationsTable initialCerts={certs || []} />

      </main>
    </div>
  )
}