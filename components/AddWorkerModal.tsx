"use client"

import { useState, useRef } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, UploadCloud, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"

export function AddWorkerModal() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("") // New Email State
  const [phone, setPhone] = useState("")
  const [certName, setCertName] = useState("")
  const [expirationDate, setExpirationDate] = useState("")
  
  const [loading, setLoading] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsExtracting(true)

    try {
      // 1. Upload the file to the Supabase 'certificates' bucket
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('certificates')
        .upload(fileName, file)

      if (uploadError) throw uploadError

      // 2. Get the public URL of the uploaded file
      const { data: { publicUrl } } = supabase.storage
        .from('certificates')
        .getPublicUrl(fileName)

      // 3. Send the URL to our AI extraction API
      const aiResponse = await fetch('/api/extract-cert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: publicUrl })
      })

      const { success, data, error } = await aiResponse.json()

      if (!success) throw new Error(error)

      // 4. Pre-fill the form with the AI's extracted data
      if (data.workerName) setName(data.workerName)
      if (data.certName) setCertName(data.certName)
      if (data.expirationDate) setExpirationDate(data.expirationDate)

    } catch (error: any) {
      alert("Error extracting data: " + error.message)
    } finally {
      setIsExtracting(false)
      // Reset the file input so the same file can be uploaded again if needed
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Insert worker (Now including email!)
      const { data: workerData, error: workerError } = await supabase
        .from("workers")
        .insert([{ name, email, phone_number: phone }])
        .select()
        .single()

      if (workerError) throw workerError

      // Check/Create certificate type
      let { data: certTypeData } = await supabase
        .from("certificate_types")
        .select("id")
        .eq("name", certName)
        .maybeSingle()

      if (!certTypeData) {
        const { data: newCert, error: certError } = await supabase
          .from("certificate_types")
          .insert([{ name: certName, validity_months: 12 }])
          .select()
          .single()
        
        if (certError) throw certError
        certTypeData = newCert
      }

      // Link them together
      const { error: certLinkError } = await supabase
        .from("worker_certificates")
        .insert([
          {
            worker_id: workerData.id,
            certificate_type_id: certTypeData?.id,
            expiration_date: expirationDate,
          },
        ])

      if (certLinkError) throw certLinkError

      // Reset and close
      setName("")
      setEmail("") // Reset email
      setPhone("")
      setCertName("")
      setExpirationDate("")
      setOpen(false)
      router.refresh()
    } catch (error: any) {
      alert("Error adding worker: " + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-blue-600 text-white shadow hover:bg-blue-700 h-9 px-4 py-2">
        <Plus className="mr-2 h-4 w-4" /> Add Worker
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Worker & Certificate</DialogTitle>
        </DialogHeader>

        {/* AI Upload Zone */}
        <div className="mt-4 border-2 border-dashed border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center bg-slate-50 relative overflow-hidden">
          {isExtracting ? (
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
                onChange={handleFileUpload}
              />
            </>
          )}
        </div>

        <div className="relative my-4 flex items-center">
          <div className="grow border-t border-slate-200"></div>
          <span className="shrink-0 mx-4 text-slate-400 text-xs uppercase tracking-wider">Or enter manually</span>
          <div className="grow border-t border-slate-200"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              required
            />
          </div>

          {/* NEW EMAIL FIELD */}
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. worker@example.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number (for SMS alerts)</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +15550004444"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="certName">Certificate Type</Label>
            <Input
              id="certName"
              value={certName}
              onChange={(e) => setCertName(e.target.value)}
              placeholder="e.g. OSHA-30 or Forklift Cert"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="expirationDate">Expiration Date</Label>
            <Input
              id="expirationDate"
              type="date"
              value={expirationDate}
              onChange={(e) => setExpirationDate(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={loading || isExtracting}>
            {loading ? "Saving to Database..." : "Confirm & Save Worker"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}