"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRouter } from "next/navigation"

interface EditRecordModalProps {
  record: any
  isOpen: boolean
  onClose: () => void
}

export function EditRecordModal({ record, isOpen, onClose }: EditRecordModalProps) {
  const [name, setName] = useState(record?.workers?.name || "")
  const [certName, setCertName] = useState(record?.certificate_types?.name || "")
  const [expirationDate, setExpirationDate] = useState(
    record?.expiration_date ? record.expiration_date.split("T")[0] : ""
  )
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // 1. Update worker name
      if (record?.worker_id) {
        const { error: workerError } = await supabase
          .from("workers")
          .update({ name })
          .eq("id", record.worker_id)

        if (workerError) throw workerError
      }

      // 2. Check if certificate type exists or create a new one
      let certTypeId = record?.certificate_type_id
      if (certName !== record?.certificate_types?.name) {
        let { data: existingCert } = await supabase
          .from("certificate_types")
          .select("id")
          .eq("name", certName)
          .maybeSingle()

        if (!existingCert) {
          const { data: newCert, error: newCertError } = await supabase
            .from("certificate_types")
            .insert([{ name: certName, validity_months: 12 }])
            .select()
            .single()

          if (newCertError) throw newCertError
          certTypeId = newCert.id
        } else {
          certTypeId = existingCert.id
        }
      }

      // 3. Update the worker_certificates record
      const { error: linkError } = await supabase
        .from("worker_certificates")
        .update({
          certificate_type_id: certTypeId,
          expiration_date: expirationDate,
        })
        .eq("id", record.id)

      if (linkError) throw linkError

      onClose()
      router.refresh()
    } catch (error: any) {
      alert("Error updating record: " + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Worker & Certificate</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleUpdate} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Worker Name</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-cert">Certificate Type</Label>
            <Input
              id="edit-cert"
              value={certName}
              onChange={(e) => setCertName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-expiration">Expiration Date</Label>
            <Input
              id="edit-expiration"
              type="date"
              value={expirationDate}
              onChange={(e) => setExpirationDate(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={loading}>
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}