"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabase"
import { Search, Pencil, Trash2, Loader2, Plus, X, Award, Users } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function CertificationsTable({ initialCerts }: { initialCerts: any[] }) {
  const [certs, setCerts] = useState(initialCerts || [])
  const [searchQuery, setSearchQuery] = useState("")
  
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingRecord, setEditingRecord] = useState<any>(null)
  
  const [formData, setFormData] = useState({ name: "", validity_months: 12 })

  const handleDelete = async (id: string) => {
    if (!window.confirm("WARNING: Deleting this certificate type will also delete it from any workers currently holding it. Are you sure?")) return
    setDeletingId(id)
    const { error } = await supabase.from("certificate_types").delete().eq("id", id)
    if (!error) {
      setCerts((prev) => prev.filter((c) => c.id !== id))
    } else alert("Failed to delete certificate type.")
    setDeletingId(null)
  }

  const openAddModal = () => {
    setEditingRecord(null)
    setFormData({ name: "", validity_months: 12 })
    setIsModalOpen(true)
  }

  const openEditModal = (cert: any) => {
    setEditingRecord(cert)
    setFormData({ name: cert.name || "", validity_months: cert.validity_months || 12 })
    setIsModalOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name.trim()) return alert("Certificate Name is required.")
    
    // NEW: Duplicate Prevention logic
    const duplicate = certs.find(c => 
      c.name.toLowerCase().trim() === formData.name.toLowerCase().trim() && 
      c.id !== editingRecord?.id
    )
    if (duplicate) return alert("A certificate with this exact name already exists in your directory.")

    setIsSaving(true)

    if (editingRecord) {
      const { data, error } = await supabase.from("certificate_types").update({ name: formData.name.trim(), validity_months: formData.validity_months }).eq("id", editingRecord.id).select('*, worker_certificates(id, expiration_date)').single()
      if (!error && data) {
        setCerts((prev) => prev.map((c) => (c.id === data.id ? data : c)))
        setIsModalOpen(false)
      } else alert("Failed to update.")
    } else {
      const { data, error } = await supabase.from("certificate_types").insert([{ name: formData.name.trim(), validity_months: formData.validity_months }]).select('*, worker_certificates(id, expiration_date)').single()
      if (!error && data) {
        setCerts((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
        setIsModalOpen(false)
      } else alert("Failed to create.")
    }
    setIsSaving(false)
  }

  const filteredCerts = certs.filter((cert) => cert.name.toLowerCase().includes(searchQuery.toLowerCase()))

  return (
    <>
      <Card className="shadow-sm border-slate-200 w-full overflow-hidden">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input className="w-full pl-9 bg-white" placeholder="Search certificate types..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <Button onClick={openAddModal} className="bg-[#14305E] hover:bg-[#14305E]/90 text-white gap-2 shrink-0">
              <Plus className="h-4 w-4" /> Add Certificate Type
            </Button>
          </div>

          <div className="w-full rounded-md border border-slate-100 overflow-hidden">
            <Table className="w-full">
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="w-[35%] font-semibold">Certificate Name</TableHead>
                  <TableHead className="w-[15%] font-semibold">Default Validity</TableHead>
                  <TableHead className="w-[15%] font-semibold text-center">Active Holders</TableHead>
                  <TableHead className="w-[25%] font-semibold">Compliance Health</TableHead>
                  <TableHead className="w-[10%] text-right font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCerts.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-slate-500">No certificates found.</TableCell></TableRow>
                ) : (
                  filteredCerts.map((cert) => {
                    // Calculate Health Metrics dynamically
                    const holders = cert.worker_certificates || []
                    let expired = 0, soon = 0, cleared = 0
                    
                    holders.forEach((h: any) => {
                      const daysUntil = Math.ceil((new Date(h.expiration_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24))
                      if (daysUntil < 0) expired++
                      else if (daysUntil <= 30) soon++
                      else cleared++
                    })

                    return (
                      <TableRow key={cert.id} className="hover:bg-slate-50/50 transition-colors">
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                              <Award className="h-4 w-4" />
                            </div>
                            <span className="text-slate-900 line-clamp-2" title={cert.name}>{cert.name}</span>
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-slate-600 whitespace-nowrap">
                          {cert.validity_months ? `${cert.validity_months} Months` : <span className="text-slate-400 italic">Not set</span>}
                        </TableCell>

                        <TableCell className="text-center font-medium text-slate-700">
                          <div className="flex items-center justify-center gap-1.5">
                            <Users className="h-4 w-4 text-slate-400" /> {holders.length}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex flex-wrap gap-1.5">
                            {holders.length === 0 && <span className="text-xs text-slate-400 italic">No active records</span>}
                            {cleared > 0 && <span className="text-[11px] font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-100">{cleared} Cleared</span>}
                            {soon > 0 && <span className="text-[11px] font-medium text-yellow-700 bg-yellow-50 px-2 py-0.5 rounded-full border border-yellow-100">{soon} Soon</span>}
                            {expired > 0 && <span className="text-[11px] font-medium text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-100">{expired} Expired</span>}
                          </div>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600" onClick={() => openEditModal(cert)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600" onClick={() => handleDelete(cert.id)}>
                              {deletingId === cert.id ? <Loader2 className="h-4 w-4 animate-spin text-red-600" /> : <Trash2 className="h-4 w-4" />}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>

      {/* --- ADD/EDIT MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-lg text-slate-900">{editingRecord ? "Edit Certificate" : "New Certificate Type"}</h3>
                <p className="text-sm text-slate-500">Configure certification details</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsModalOpen(false)} className="h-8 w-8"><X className="h-4 w-4" /></Button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Certificate Name</label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="bg-slate-50" placeholder="e.g. OSHA 30-Hour" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Validity Period (Months)</label>
                <Input type="number" value={formData.validity_months} onChange={(e) => setFormData({ ...formData, validity_months: parseInt(e.target.value) || 0 })} className="bg-slate-50" min="1" />
                <p className="text-xs text-slate-500 mt-1">Used to calculate default expiration dates.</p>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSaving}>{isSaving ? "Saving..." : "Save Certificate"}</Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}