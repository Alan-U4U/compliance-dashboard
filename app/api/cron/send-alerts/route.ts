import { NextResponse } from 'next/server'
import { sendComplianceAlert } from '@/lib/email'
import { sendSmsAlert } from '@/lib/sms'

export async function POST(req: Request) {
  try {
    const { workerName, workerPhone, certName, expirationDate } = await req.json()

    // Calculate exactly how many days until expiration
    const daysUntil = Math.ceil(
      (new Date(expirationDate).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
    )

    // 1. ALWAYS send the SMS/Email Gateway alert directly to the worker
    if (workerPhone) {
      await sendSmsAlert({
        workerName,
        workerPhone,
        certName,
        daysUntilExpired: daysUntil,
      })
    }

    // 2. ESCALATION MATRIX: Only notify the Operations Manager if it's getting critical (7 days or less)
    if (daysUntil <= 7) {
      await sendComplianceAlert({
        workerName,
        certName,
        expirationDate,
        adminEmail: process.env.MANAGER_EMAIL || 'kweklen3321@gmail.com', 
      })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Cron Error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}