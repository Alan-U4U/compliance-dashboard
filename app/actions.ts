"use server"

import { sendComplianceAlert } from "@/lib/email"
import { sendSmsAlert } from "@/lib/sms"

export async function triggerTestAlerts(emailAddress: string, phoneNumber: string) {
  if (!emailAddress || !phoneNumber) {
    return { success: false, message: "Please provide both an email and a phone number." }
  }

  // 1. Fire Test Email
  const emailResult = await sendComplianceAlert({
    workerName: "Marcus Vance",
    certName: "OSHA-30 Safety Certification",
    expirationDate: "August 15, 2026",
    adminEmail: emailAddress,
  })

  // 2. Fire Test SMS (Simulating 15 days until expiration)
  const smsResult = await sendSmsAlert({
    workerName: "Marcus Vance",
    workerPhone: phoneNumber,
    certName: "OSHA-30 Safety Certification",
    daysUntilExpired: 15,
  })

  if (emailResult.success && smsResult.success) {
    return { success: true, message: "Test Email & SMS sent successfully!" }
  } else {
    return { 
      success: false, 
      message: `Error. Email: ${emailResult.success}, SMS: ${smsResult.success ? 'Success' : smsResult.error}` 
    }
  }
}