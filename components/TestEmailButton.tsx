"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { triggerTestAlerts } from "@/app/actions"
import { Mail, Phone } from "lucide-react"

export function TestEmailButton() {
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setStatus(null)

    const res = await triggerTestAlerts(email, phone)
    setStatus(res.message)
    setLoading(false)
  }

  return (
    <div className="flex flex-col items-end">
      <form onSubmit={handleTest} className="flex gap-2 items-center bg-white p-4 rounded-lg border border-slate-200 shadow-sm w-full max-w-2xl">
        <div className="relative flex-1">
          <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="email"
            placeholder="Test email..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="pl-9"
            required
          />
        </div>
        <div className="relative flex-1">
          <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            type="text"
            placeholder="Test phone (e.g. 7187303161@vtext.com)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="pl-9"
            required
          />
        </div>
        <Button type="submit" variant="outline" disabled={loading}>
          {loading ? "Sending..." : "Test Alerts"}
        </Button>
      </form>
      {status && (
        <p className={`text-xs mt-2 font-medium ${status.includes("successfully") ? "text-green-600" : "text-red-600"}`}>
          {status}
        </p>
      )}
    </div>
  )
}