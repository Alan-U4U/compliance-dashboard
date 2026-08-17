"use client"

import { useState, useRef } from "react"
import { supabase } from "@/lib/supabase"
import { Search, Pencil, Trash2, Loader2, UserPlus, X, Award, UploadCloud } from "lucide-react"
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

export function WorkersTable({ initialWorkers, certificateTypes }: { initialWorkers: any[], certificateTypes: any[] }) {
  const [workers, setWorkers] = useState(initialWorkers || [])
  const [localCertTypes, setLocalCertTypes] = useState(certificateTypes || [])
  const [searchQuery, setSearchQuery] = useState("")
  
  const [deletingId, setDeletingId] = useState<string | null>(null)
  
  const [isWorkerModalOpen, setIsWorkerModalOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingRecord, setEditingRecord] = useState<any>(null)
  const [formData, setFormData] = useState({ name: "", email: "", phone: "" })

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [isAssigning, setIsAssigning] = useState(false)
  const [activeWorker, setActiveWorker] = useState<any>(null)
  const [assignData, setAssignData] = useState({ certId: "", date: "" })
  
  const [isCreatingNewCert, setIsCreatingNewCert] = useState(false)
  const [newCertName, setNewCertName] = useState("")
  
  // States and Refs for AI Scanner
  const [isScanning, setIsScanning] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // --- DELETE WORKER LOGIC --- //
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this worker? This will also delete all their certifications.")) return
    setDeletingId(id)
    const { error } = await supabase.from("workers").delete().eq("id", id)
    if (!error) {
      setWorkers((prev) => prev.filter((w) => w.id !== id))
    } else alert("Failed to delete worker.")
    setDeletingId(null)
  }

  // --- SAVE WORKER LOGIC --- //
  const handleSaveWorker = async () => {
    if (!formData.name) return alert("Worker Name is required.")
    setIsSaving(true)

    if (editingRecord) {
      const { data, error } = await supabase.from("workers").update({ name: formData.name, email: formData.email, phone_number: formData.phone }).eq("id", editingRecord.id).select().single()
      if (!error && data) { setWorkers((prev) => prev.map((w) => (w.id === data.id ? data : w))); setIsWorkerModalOpen(false); }
    } else {
      const { data, error } = await supabase.from("workers").insert([{ name: formData.name, email: formData.email, phone_number: formData.phone }]).select().single()
      if (!error && data) { setWorkers((prev) => [...prev, data]); setIsWorkerModalOpen(false); }
    }
    setIsSaving(false)
  }

  // --- ASSIGN CERTIFICATE LOGIC --- //
  const openAssignModal = (worker: any) => {
    setActiveWorker(worker)
    setAssignData({ certId: "", date: "" })
    setIsCreatingNewCert(false)
    setNewCertName("")
    setIsAssignModalOpen(true)
  }

  // --- AI SCANNER LOGIC (Using your exact AddWorkerModal workflow) --- //
  const handleAIScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsScanning(true)

    try {
      // 1. Upload the file to the Supabase 'certificates' bucket
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      
      const { error: uploadError } = await supabase.storage
        .from('certificates')
        .upload(fileName, file)

      if (uploadError) throw uploadError

      // 2. Get the public URL of the uploaded file
      const { data: { publicUrl } } = supabase.storage
        .from('certificates')
        .getPublicUrl(fileName)

      // 3. Send the URL to your existing AI extraction API
      const aiResponse = await fetch('/api/extract-cert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: publicUrl })
      })

      const { success, data, error } = await aiResponse.json()

      if (!success) throw new Error(error)

      // 4. Pre-fill the form with the AI's extracted data
      setIsCreatingNewCert(true)
      if (data.certName) setNewCertName(data.certName)
      if (data.expirationDate) setAssignData(prev => ({ ...prev, date: data.expirationDate }))

    } catch (error: any) {
      alert("Error extracting data: " + error.message)
    } finally {
      setIsScanning(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleAssignCert = async () => {
    if (!assignData.date) return alert("Please select an expiration date.")
    if (!isCreatingNewCert && !assignData.certId) return alert("Please select a certificate.")
    if (isCreatingNewCert && !newCertName.trim()) return alert("Please enter a new certificate name.")

    setIsAssigning(true)
    let targetCertId = assignData.certId

    if (isCreatingNewCert) {
      const { data: newCert, error: newCertError } = await supabase
        .from("certificate_types")
        .insert([{ name: newCertName.trim(), validity_months: 12 }])
        .select()
        .single()
        
      if (newCertError) { 
        alert("Failed to create new certificate type: " + newCertError.message); 
        setIsAssigning(false); 
        return; 
      }
      targetCertId = newCert.id
      setLocalCertTypes((prev) => [...prev, newCert].sort((a, b) => a.name.localeCompare(b.name)))
    }

    const { error } = await supabase.from("worker_certificates").insert([{ worker_id: activeWorker.id, certificate_type_id: targetCertId, expiration_date: assignData.date }])

    if (!error) {
      alert("Success! This certification is now active.")
      setIsAssignModalOpen(false)
    } else alert("Failed to assign certificate: " + error.message)
    setIsAssigning(false)
  }

  const filteredWorkers = workers.filter((w) => w.name.toLowerCase().includes(searchQuery.toLowerCase()) || w.email?.toLowerCase().includes(searchQuery.toLowerCase()))
  const getInitials = (name: string) => name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()

  return (
    <>
      <Card className="shadow-sm border-slate-200 w-full overflow-hidden">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input className="w-full pl-9 bg-white" placeholder="Search by name or email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <Button onClick={() => { setEditingRecord(null); setFormData({ name: "", email: "", phone: "" }); setIsWorkerModalOpen(true); }} className="bg-[#14305E] hover:bg-[#14305E]/90 text-white gap-2 shrink-0">
              <UserPlus className="h-4 w-4" /> Add New Worker
            </Button>
          </div>

          <div className="w-full rounded-md border border-slate-100 overflow-hidden">
            <Table className="w-full">
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="w-[30%] font-semibold">Name</TableHead>
                  <TableHead className="w-[25%] font-semibold">Email</TableHead>
                  <TableHead className="w-[25%] font-semibold">Phone</TableHead>
                  <TableHead className="w-[20%] text-right font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWorkers.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-8 text-slate-500">No workers found.</TableCell></TableRow>
                ) : (
                  filteredWorkers.map((worker) => (
                    <TableRow key={worker.id} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 text-xs font-bold shrink-0">{getInitials(worker.name || "NA")}</div>
                          <span className="text-slate-900">{worker.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">{worker.email || <span className="text-slate-400 italic">No email</span>}</TableCell>
                      <TableCell className="text-slate-600">{worker.phone_number || <span className="text-slate-400 italic">No phone</span>}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" title="Assign Certificate" className="h-8 w-8 text-slate-400 hover:text-emerald-600" onClick={() => openAssignModal(worker)}>
                            <Award className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600" onClick={() => { setEditingRecord(worker); setFormData({ name: worker.name, email: worker.email, phone: worker.phone_number }); setIsWorkerModalOpen(true); }}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600" onClick={() => handleDelete(worker.id)}>
                            {deletingId === worker.id ? <Loader2 className="h-4 w-4 animate-spin text-red-600" /> : <Trash2 className="h-4 w-4" />}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </Card>

      {/* --- WORKER MODAL (ADD/EDIT) --- */}
      {isWorkerModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-6">
              <div><h3 className="font-bold text-lg text-slate-900">{editingRecord ? "Edit Worker" : "Add New Worker"}</h3></div>
              <Button variant="ghost" size="icon" onClick={() => setIsWorkerModalOpen(false)} className="h-8 w-8"><X className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label><Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="bg-slate-50" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label><Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="bg-slate-50" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label><Input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="bg-slate-50" /></div>
            </div>
            <div className="mt-8 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsWorkerModalOpen(false)}>Cancel</Button>
              <Button onClick={handleSaveWorker} className="bg-blue-600 text-white" disabled={isSaving}>{isSaving ? "Saving..." : "Save Worker"}</Button>
            </div>
          </div>
        </div>
      )}

      {/* --- ASSIGN CERTIFICATE MODAL WITH AI UPLOADER --- */}
      {isAssignModalOpen && activeWorker && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 w-full max-w-md p-6">
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-lg text-slate-900">Assign Certificate</h3>
                <p className="text-sm text-slate-500">Adding record for {activeWorker.name}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsAssignModalOpen(false)} className="h-8 w-8"><X className="h-4 w-4" /></Button>
            </div>

            {/* AI Upload Zone */}
            <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center bg-slate-50 mb-4 relative overflow-hidden">
              {isScanning ? (
                <div className="flex flex-col items-center text-blue-600">
                  <Loader2 className="h-8 w-8 animate-spin mb-2" />
                  <p className="text-sm font-medium">AI is extracting details...</p>
                </div>
              ) : (
                <>
                  <UploadCloud className="h-8 w-8 text-slate-400 mb-2" />
                  <p className="text-sm text-slate-600 font-medium mb-1">Auto-fill with AI</p>
                  <p className="text-xs text-slate-500 mb-4 text-center">Upload a certificate image or PDF to extract details.</p>
                  <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                    Choose File
                  </Button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*,application/pdf"
                    onChange={handleAIScan}
                  />
                </>
              )}
            </div>

            <div className="relative my-4 flex items-center">
              <div className="grow border-t border-slate-200"></div>
              <span className="shrink-0 mx-4 text-slate-400 text-xs uppercase tracking-wider">Or enter manually</span>
              <div className="grow border-t border-slate-200"></div>
            </div>

            {/* Manual Entry Form */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Certificate Type</label>
                {!isCreatingNewCert ? (
                  <div className="flex flex-col">
                    <select 
                      className="w-full bg-slate-50 border border-slate-200 rounded-md h-10 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      value={assignData.certId}
                      onChange={(e) => setAssignData({ ...assignData, certId: e.target.value })}
                    >
                      <option value="" disabled>-- Select a Certificate --</option>
                      {localCertTypes.map((cert: any) => (
                        <option key={cert.id} value={cert.id}>{cert.name}</option>
                      ))}
                    </select>
                    <button type="button" onClick={() => setIsCreatingNewCert(true)} className="text-xs text-blue-600 hover:underline mt-2 self-start font-medium">
                      + Or create a new certificate type
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col">
                    <Input 
                      type="text" 
                      placeholder="e.g. Forklift Operator Safety" 
                      value={newCertName} 
                      onChange={(e) => setNewCertName(e.target.value)} 
                      className="bg-slate-50 border-blue-200 focus-visible:ring-blue-500" 
                    />
                    <button type="button" onClick={() => { setIsCreatingNewCert(false); setNewCertName(""); }} className="text-xs text-slate-500 hover:underline mt-2 self-start">
                      Cancel and choose from existing
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expiration Date</label>
                <Input type="date" value={assignData.date} onChange={(e) => setAssignData({ ...assignData, date: e.target.value })} className="bg-slate-50" />
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsAssignModalOpen(false)}>Cancel</Button>
              <Button onClick={handleAssignCert} className="bg-emerald-600 hover:bg-emerald-700 text-white" disabled={isAssigning}>
                {isAssigning ? "Assigning..." : "Assign to Worker"}
              </Button>
            </div>
            
          </div>
        </div>
      )}
    </>
  )
}