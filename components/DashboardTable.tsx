"use client"

import React, { useState, useMemo } from "react"
import { supabase } from "@/lib/supabase"
import { Search, Download, Pencil, Trash2, X, Loader2, ChevronDown, ChevronRight } from "lucide-react"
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

// --- STATUS HELPER LOGIC --- //
// We added a 'weight' so we can mathematically find the "worst" status for the master badge
function getStatus(expirationDate: string) {
  const daysUntil = Math.ceil(
    (new Date(expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
  )
  if (daysUntil < 0) return { label: "Expired", class: "bg-red-50 text-red-700 border-red-100", weight: 3 }
  if (daysUntil <= 30) return { label: "Renew Soon", class: "bg-yellow-50 text-yellow-700 border-yellow-100", weight: 2 }
  return { label: "Cleared", class: "bg-green-50 text-green-700 border-green-100", weight: 1 }
}

export function DashboardTable({ initialRecords }: { initialRecords: any[] }) {
  const [records, setRecords] = useState(initialRecords || [])
  const [searchQuery, setSearchQuery] = useState("")
  const [activeFilter, setActiveFilter] = useState("All")
  
  // NEW: Accordion State
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingRecord, setEditingRecord] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)
  
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", date: "" })

  // --- ACTIONS LOGIC --- //
  
  const toggleRow = (workerId: string) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(workerId)) {
      newExpanded.delete(workerId)
    } else {
      newExpanded.add(workerId)
    }
    setExpandedRows(newExpanded)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this certification?")) return
    
    setDeletingId(id)
    const { error } = await supabase.from("worker_certificates").delete().eq("id", id)
    
    if (!error) {
      setRecords((prev) => prev.filter((r) => r.id !== id))
    } else {
      console.error("Failed to delete:", error.message)
      alert("Failed to delete record. Please try again.")
    }
    setDeletingId(null)
  }

  const openEditModal = (record: any) => {
    setEditingRecord(record)
    setEditForm({
      name: record.workers?.name || "",
      email: record.workers?.email || "",
      phone: record.workers?.phone_number || "",
      date: record.expiration_date || ""
    })
  }

  const handleSaveEdit = async () => {
    if (!editingRecord) return
    setIsSaving(true)

    const { error: workerError } = await supabase
      .from("workers")
      .update({ name: editForm.name, email: editForm.email, phone_number: editForm.phone })
      .eq("id", editingRecord.worker_id)

    const { error: certError } = await supabase
      .from("worker_certificates")
      .update({ expiration_date: editForm.date })
      .eq("id", editingRecord.id)

    if (!workerError && !certError) {
      // Because groupedData is derived from records via useMemo, 
      // updating records instantly updates the groups too!
      setRecords((prev) =>
        prev.map((r) => {
          if (r.id === editingRecord.id) {
            return { ...r, expiration_date: editForm.date, workers: { ...r.workers, name: editForm.name, email: editForm.email, phone_number: editForm.phone } }
          }
          if (r.worker_id === editingRecord.worker_id) {
            return { ...r, workers: { ...r.workers, name: editForm.name, email: editForm.email, phone_number: editForm.phone } }
          }
          return r
        })
      )
      setEditingRecord(null)
    } else {
      console.error("Failed to update:", workerError?.message || certError?.message)
      alert("Failed to update record. Please check the console.")
    }
    setIsSaving(false)
  }

  // --- GROUPING & FILTERING LOGIC --- //
  
  // 1. Group the flat records into Worker-centric objects
  const groupedData = useMemo(() => {
    const groups: Record<string, any> = {}

    records.forEach((record) => {
      const workerId = record.worker_id
      const status = getStatus(record.expiration_date)

      if (!groups[workerId]) {
        groups[workerId] = {
          worker_id: workerId,
          worker: record.workers,
          certificates: [],
          masterStatusWeight: 0,
          masterStatusLabel: "Cleared",
          masterStatusClass: "bg-green-50 text-green-700 border-green-100",
          nearestDate: record.expiration_date
        }
      }

      // Add cert to worker's array
      groups[workerId].certificates.push({ ...record, computedStatus: status })

      // Determine Master Status (Weakest Link)
      if (status.weight > groups[workerId].masterStatusWeight) {
        groups[workerId].masterStatusWeight = status.weight
        groups[workerId].masterStatusLabel = status.label
        groups[workerId].masterStatusClass = status.class
      }

      // Track the nearest expiration date for the parent row
      if (new Date(record.expiration_date) < new Date(groups[workerId].nearestDate)) {
        groups[workerId].nearestDate = record.expiration_date
      }
    })

    // Convert object back to array
    return Object.values(groups)
  }, [records])

  // 2. Filter the grouped data based on Search and Status Filter
  const filteredGroups = groupedData.filter((group) => {
    const searchLower = searchQuery.toLowerCase()
    
    // Check if worker name matches OR if any certificate name matches
    const matchesSearch = 
      group.worker?.name.toLowerCase().includes(searchLower) ||
      group.certificates.some((c: any) => c.certificate_types?.name.toLowerCase().includes(searchLower))

    // Filter based on the MASTER status of the worker
    const ms = group.masterStatusLabel
    const matchesFilter = 
      activeFilter === "All" ||
      (activeFilter === "Cleared" && ms === "Cleared") ||
      (activeFilter === "Expiring Soon" && ms === "Renew Soon") ||
      (activeFilter === "Expired" && ms === "Expired") ||
      (activeFilter === "Grounded" && ms === "Expired") 

    return matchesSearch && matchesFilter
  })

  // --- CSV EXPORT LOGIC --- //
  const handleExportCSV = () => {
    if (filteredGroups.length === 0) {
      alert("No records to export.")
      return
    }

    const headers = ["Worker Name", "Email Address", "Phone Number", "Certificate Name", "Expiration Date", "Status"]
    const csvRows: string[] = []

    // Flatten the filtered groups back out for the CSV export
    filteredGroups.forEach((group) => {
      group.certificates.forEach((cert: any) => {
        csvRows.push([
          `"${group.worker?.name || ""}"`,
          `"${group.worker?.email || ""}"`,
          `"${group.worker?.phone_number || ""}"`,
          `"${cert.certificate_types?.name || ""}"`,
          `"${cert.expiration_date}"`,
          `"${cert.computedStatus.label}"`
        ].join(","))
      })
    })

    const csvContent = [headers.join(","), ...csvRows].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    
    link.setAttribute("href", url)
    link.setAttribute("download", `CertiTrack_Export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = "hidden"
    
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()
  }

  return (
    <>
      <Card className="shadow-sm border-slate-200 w-full overflow-hidden">
        <div className="p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">Active Certifications</h2>
          
          <div className="flex flex-col gap-4 mb-6">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                className="w-full pl-9 bg-white" 
                placeholder="Search workers or certifications..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-4">
              <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 hide-scrollbar">
                {["All", "Cleared", "Expiring Soon", "Expired", "Grounded"].map((filter) => (
                  <Button 
                    key={filter}
                    variant={activeFilter === filter ? "default" : "outline"}
                    onClick={() => setActiveFilter(filter)}
                    className={
                      activeFilter === filter 
                        ? "bg-[#14305E] text-white hover:bg-[#14305E]/90 whitespace-nowrap" 
                        : "bg-white whitespace-nowrap"
                    }
                  >
                    {filter}
                  </Button>
                ))}
              </div>
              
              <Button 
                variant="outline" 
                onClick={handleExportCSV}
                className="flex items-center gap-2 bg-white shrink-0 hover:bg-slate-50"
              >
                <Download className="h-4 w-4 text-blue-600" /> 
                <span className="text-slate-700 font-medium">Export</span>
              </Button>
            </div>
          </div>

          <div className="w-full rounded-md border border-slate-100 overflow-hidden">
            <Table className="w-full table-fixed">
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="w-[30%] font-semibold">Worker</TableHead>
                  <TableHead className="w-[20%] font-semibold text-center">Tracked Certs</TableHead>
                  <TableHead className="w-[20%] font-semibold">Next Expiration</TableHead>
                  <TableHead className="w-[20%] font-semibold">Master Status</TableHead>
                  <TableHead className="w-[10%] text-right font-semibold">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGroups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                      No matching workers found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredGroups.map((group) => {
                    const isExpanded = expandedRows.has(group.worker_id)
                    
                    return (
                      <React.Fragment key={group.worker_id}>
                        {/* --- PARENT ROW --- */}
                        <TableRow 
                          className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                          onClick={() => toggleRow(group.worker_id)}
                        >
                          <TableCell className="font-medium truncate">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-700 text-xs font-bold shrink-0">
                                {getInitials(group.worker?.name || "NA")}
                              </div>
                              <span className="text-slate-900 truncate font-semibold">{group.worker?.name}</span>
                            </div>
                          </TableCell>
                          
                          <TableCell className="text-slate-500 text-center font-medium">
                            {group.certificates.length} {group.certificates.length === 1 ? "Cert" : "Certs"}
                          </TableCell>

                          <TableCell className="text-slate-600 whitespace-nowrap">
                            {new Date(group.nearestDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </TableCell>

                          <TableCell>
                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${group.masterStatusClass}`}>
                              {group.masterStatusLabel}
                            </span>
                          </TableCell>

                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400">
                              {isExpanded ? <ChevronDown className="h-5 w-5 text-slate-600" /> : <ChevronRight className="h-5 w-5 text-slate-400" />}
                            </Button>
                          </TableCell>
                        </TableRow>

                        {/* --- EXPANDED CHILD ROW --- */}
                        {isExpanded && (
                          <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                            <TableCell colSpan={5} className="p-0 border-b-0">
                              <div className="bg-slate-50 px-8 py-4 border-l-4 border-l-blue-400">
                                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Individual Certifications</h4>
                                <div className="space-y-2">
                                  {group.certificates.map((cert: any) => (
                                    <div key={cert.id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 w-full">
                                        <span className="font-medium text-slate-800 w-[30%] truncate" title={cert.certificate_types?.name}>
                                          {cert.certificate_types?.name}
                                        </span>
                                        <span className="text-sm text-slate-500 w-[20%]">
                                          Exp: {new Date(cert.expiration_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                                        </span>
                                        <span className="w-[20%]">
                                          <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${cert.computedStatus.class}`}>
                                            {cert.computedStatus.label}
                                          </span>
                                        </span>
                                      </div>
                                      <div className="flex gap-1 shrink-0">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600" onClick={() => openEditModal(cert)}>
                                          <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600" onClick={() => handleDelete(cert.id)}>
                                          {deletingId === cert.id ? <Loader2 className="h-4 w-4 animate-spin text-red-600" /> : <Trash2 className="h-4 w-4" />}
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
          
          <div className="mt-4 flex items-center justify-between text-sm text-slate-500 pt-4 border-t border-slate-100">
            <div>
              Showing 1 to {filteredGroups.length} of {filteredGroups.length} workers
            </div>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled className="bg-white px-2">
                &lt;
              </Button>
              <Button variant="default" size="sm" className="bg-blue-50 text-blue-600 hover:bg-blue-100 shadow-none px-3">
                1
              </Button>
              <Button variant="outline" size="sm" disabled className="bg-white px-2">
                &gt;
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* --- UPGRADED EDIT MODAL OVERLAY --- */}
      {editingRecord && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-lg text-slate-900">Edit Details</h3>
                <p className="text-sm text-slate-500">Update worker or certificate info</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setEditingRecord(null)} className="h-8 w-8">
                <X className="h-4 w-4 text-slate-500" />
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <Input 
                  type="text" 
                  value={editForm.name} 
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full bg-slate-50"
                  placeholder="e.g., Marcus Johnson"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                <Input 
                  type="email" 
                  value={editForm.email} 
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="w-full bg-slate-50"
                  placeholder="worker@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
                <Input 
                  type="tel" 
                  value={editForm.phone} 
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full bg-slate-50"
                  placeholder="+17187303161 or email gateway"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Expiration Date</label>
                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 mb-2">
                  <p className="text-xs font-semibold text-blue-800 mb-1">Certificate:</p>
                  <p className="text-sm text-blue-900 truncate">{editingRecord.certificate_types?.name}</p>
                </div>
                <Input 
                  type="date" 
                  value={editForm.date} 
                  onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                  className="w-full bg-white"
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setEditingRecord(null)}>Cancel</Button>
              <Button 
                onClick={handleSaveEdit} 
                className="bg-blue-600 hover:bg-blue-700"
                disabled={isSaving}
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </div>

          </div>
        </div>
      )}
    </>
  )
}