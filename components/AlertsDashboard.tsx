"use client"

import { useState } from "react"
import { Search, Bell, Mail, Smartphone, CalendarClock, CheckCircle2, X, Loader2, Send } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// --- PREDICTIVE ALERT LOGIC --- //
function getNextAlert(expirationDate: string) {
  const expDate = new Date(expirationDate)
  const today = new Date()
  
  expDate.setHours(0,0,0,0)
  today.setHours(0,0,0,0)
  
  const daysUntilExpiry = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 3600 * 24))
  
  let nextAlertType = ""
  let scheduledDate = new Date(expDate)
  let statusColor = ""

  if (daysUntilExpiry > 30) {
    nextAlertType = "30-Day Warning"
    scheduledDate.setDate(expDate.getDate() - 30)
    statusColor = "text-blue-700 bg-blue-50 border-blue-200"
  } else if (daysUntilExpiry > 15) {
    nextAlertType = "15-Day Warning"
    scheduledDate.setDate(expDate.getDate() - 15)
    statusColor = "text-yellow-700 bg-yellow-50 border-yellow-200"
  } else if (daysUntilExpiry > 7) {
    nextAlertType = "7-Day Warning"
    scheduledDate.setDate(expDate.getDate() - 7)
    statusColor = "text-orange-700 bg-orange-50 border-orange-200"
  } else if (daysUntilExpiry > 0) {
    nextAlertType = "Day-Of Expiration"
    scheduledDate = expDate
    statusColor = "text-red-700 bg-red-50 border-red-200"
  } else if (daysUntilExpiry > -7) {
     nextAlertType = "7-Day Overdue"
     scheduledDate.setDate(expDate.getDate() + 7)
     statusColor = "text-red-700 bg-red-50 border-red-200"
  } else if (daysUntilExpiry > -15) {
     nextAlertType = "15-Day Overdue"
     scheduledDate.setDate(expDate.getDate() + 15)
     statusColor = "text-red-700 bg-red-50 border-red-200"
  } else if (daysUntilExpiry > -30) {
     nextAlertType = "30-Day Overdue"
     scheduledDate.setDate(expDate.getDate() + 30)
     statusColor = "text-red-700 bg-red-50 border-red-200"
  } else {
     return null 
  }

  const daysUntilAlert = Math.ceil((scheduledDate.getTime() - today.getTime()) / (1000 * 3600 * 24))
  
  return { type: nextAlertType, date: scheduledDate, class: statusColor, daysUntilAlert, daysUntilExpiry }
}

export function AlertsDashboard({ initialRecords }: { initialRecords: any[] }) {
  const [searchQuery, setSearchQuery] = useState("")

  // --- ON-DEMAND MESSAGE STATE --- //
  const [messageModal, setMessageModal] = useState<{ isOpen: boolean, type: "email" | "sms" | null, record: any | null }>({
    isOpen: false,
    type: null,
    record: null
  })
  const [messageBody, setMessageBody] = useState("")
  const [isSending, setIsSending] = useState(false)

  const upcomingAlerts = initialRecords
    .map(record => ({ ...record, alertData: getNextAlert(record.expiration_date) }))
    .filter(record => record.alertData !== null) 
    .sort((a, b) => a.alertData!.date.getTime() - b.alertData!.date.getTime())

  const filteredAlerts = upcomingAlerts.filter((record) => 
    record.workers?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    record.certificate_types?.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const alertsNext7Days = upcomingAlerts.filter(r => r.alertData!.daysUntilAlert <= 7 && r.alertData!.daysUntilAlert >= 0).length
  const alertsToday = upcomingAlerts.filter(r => r.alertData!.daysUntilAlert === 0).length

  const getInitials = (name: string) => name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()

  // --- PREPARE & OPEN MODAL --- //
  const openMessageModal = (record: any, type: "email" | "sms") => {
    const days = record.alertData.daysUntilExpiry
    let defaultMsg = ""

    if (days > 0) {
      defaultMsg = `Hi ${record.workers.name}, friendly reminder from CertiTrack: Your ${record.certificate_types.name} certification is expiring in ${days} days (${new Date(record.expiration_date).toLocaleDateString()}). Please submit your renewal as soon as possible.`
    } else {
      defaultMsg = `URGENT: Hi ${record.workers.name}, your ${record.certificate_types.name} certification has expired as of ${new Date(record.expiration_date).toLocaleDateString()}. You are not cleared for dispatch until this is updated.`
    }

    setMessageBody(defaultMsg)
    setMessageModal({ isOpen: true, type, record })
  }

  // --- SEND MESSAGE ACTION VIA CRON API --- //
  const handleSendMessage = async () => {
    if (!messageModal.record) return
    setIsSending(true)

    try {
      const response = await fetch("/api/cron/send-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workerName: messageModal.record.workers.name,
          workerPhone: messageModal.type === "sms" ? messageModal.record.workers.phone_number : null,
          certName: messageModal.record.certificate_types.name,
          expirationDate: messageModal.record.expiration_date,
        })
      })

      if (!response.ok) throw new Error("Failed to trigger alert")
      
      alert(`Success! Compliance alert triggered for ${messageModal.record.workers.name}.`)
      setMessageModal({ isOpen: false, type: null, record: null })
      
    } catch (error: any) {
      console.error(error)
      alert("Error triggering alert. Check the console.")
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="space-y-6">
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 border-slate-200 shadow-sm flex items-center gap-4">
          <div className="bg-blue-50 p-3 rounded-lg"><Bell className="h-6 w-6 text-blue-600" /></div>
          <div><p className="text-sm font-medium text-slate-500">Active Monitors</p><h3 className="text-2xl font-bold text-slate-900">{upcomingAlerts.length}</h3></div>
        </Card>
        <Card className="p-6 border-slate-200 shadow-sm flex items-center gap-4">
          <div className="bg-orange-50 p-3 rounded-lg"><CalendarClock className="h-6 w-6 text-orange-600" /></div>
          <div><p className="text-sm font-medium text-slate-500">Sending Next 7 Days</p><h3 className="text-2xl font-bold text-slate-900">{alertsNext7Days}</h3></div>
        </Card>
        <Card className="p-6 border-slate-200 shadow-sm flex items-center gap-4">
          <div className="bg-emerald-50 p-3 rounded-lg"><CheckCircle2 className="h-6 w-6 text-emerald-600" /></div>
          <div><p className="text-sm font-medium text-slate-500">Sending Today</p><h3 className="text-2xl font-bold text-slate-900">{alertsToday}</h3></div>
        </Card>
      </div>

      <Card className="shadow-sm border-slate-200 w-full overflow-hidden">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-slate-900">Upcoming Notification Pipeline</h2>
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input className="w-full pl-9 bg-white" placeholder="Search workers or certs..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
          </div>

          <div className="w-full rounded-md border border-slate-100 overflow-hidden">
            <Table className="w-full">
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="w-[25%] font-semibold">Worker</TableHead>
                  <TableHead className="w-[25%] font-semibold">Certificate</TableHead>
                  <TableHead className="w-[20%] font-semibold">Scheduled For</TableHead>
                  <TableHead className="w-[15%] font-semibold">Alert Stage</TableHead>
                  <TableHead className="w-[15%] text-right font-semibold">Manual Send</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAlerts.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8 text-slate-500">No upcoming alerts found.</TableCell></TableRow>
                ) : (
                  filteredAlerts.map((record) => {
                    const alert = record.alertData!
                    const isToday = alert.daysUntilAlert === 0

                    return (
                      <TableRow key={record.id} className={`hover:bg-slate-50/50 transition-colors ${isToday ? "bg-blue-50/30" : ""}`}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 text-xs font-bold shrink-0">{getInitials(record.workers?.name || "NA")}</div>
                            <span className="text-slate-900">{record.workers?.name}</span>
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-slate-600 truncate max-w-50" title={record.certificate_types?.name}>{record.certificate_types?.name}</TableCell>

                        <TableCell>
                          <div className="flex flex-col">
                            <span className={`font-medium ${isToday ? "text-blue-700" : "text-slate-900"}`}>{alert.date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                            <span className="text-xs text-slate-500">{isToday ? "Sending today via Cron" : `In ${alert.daysUntilAlert} days`}</span>
                          </div>
                        </TableCell>

                        <TableCell><span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${alert.class}`}>{alert.type}</span></TableCell>

                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {record.workers?.email ? (
                              <button 
                                onClick={() => openMessageModal(record, "email")}
                                className="bg-slate-100 hover:bg-blue-600 hover:text-white p-1.5 rounded text-slate-600 transition-colors cursor-pointer" 
                                title={`Send Email to ${record.workers.email}`}
                              >
                                <Mail className="h-4 w-4" />
                              </button>
                            ) : (
                              <div className="bg-slate-50 p-1.5 rounded text-slate-300" title="No email on file"><Mail className="h-4 w-4" /></div>
                            )}
                            
                            {record.workers?.phone_number ? (
                              <button 
                                onClick={() => openMessageModal(record, "sms")}
                                className="bg-slate-100 hover:bg-blue-600 hover:text-white p-1.5 rounded text-slate-600 transition-colors cursor-pointer" 
                                title={`Send SMS to ${record.workers.phone_number}`}
                              >
                                <Smartphone className="h-4 w-4" />
                              </button>
                            ) : (
                              <div className="bg-slate-50 p-1.5 rounded text-slate-300" title="No phone on file"><Smartphone className="h-4 w-4" /></div>
                            )}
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

      {/* --- ON-DEMAND MESSAGE MODAL --- */}
      {messageModal.isOpen && messageModal.record && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
            
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  Send On-Demand {messageModal.type === "email" ? "Email" : "SMS"}
                </h3>
                <p className="text-sm text-slate-500">
                  To: {messageModal.type === "email" ? messageModal.record.workers.email : messageModal.record.workers.phone_number}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setMessageModal({ isOpen: false, type: null, record: null })} className="h-8 w-8">
                <X className="h-4 w-4 text-slate-500" />
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Message Preview</label>
                <textarea 
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  className="w-full min-h-30 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                <p className="text-xs text-slate-400 mt-2">
                  Triggering this will immediately route through your backend cron and notification helpers.
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setMessageModal({ isOpen: false, type: null, record: null })}>Cancel</Button>
              <Button onClick={handleSendMessage} className="bg-blue-600 hover:bg-blue-700 gap-2 text-white" disabled={isSending}>
                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {isSending ? "Sending..." : "Send Now"}
              </Button>
            </div>

          </div>
        </div>
      )}
    </div>
  )
}