import { Resend } from 'resend'

// We will reuse the Resend API key you already set up for standard emails
const resend = new Resend(process.env.RESEND_API_KEY)

interface SendSmsAlertProps {
  workerName: string
  workerPhone: string // We will pass the carrier gateway address here (e.g., 7187303161@vtext.com)
  certName: string
  daysUntilExpired: number
}

export async function sendSmsAlert({
  workerName,
  workerPhone,
  certName,
  daysUntilExpired,
}: SendSmsAlertProps) {
  try {
    let textBody = ""
    
    if (daysUntilExpired < 0) {
      textBody = `URGENT: ${workerName}, your ${certName} has EXPIRED. You are grounded from active sites.`
    } else {
      textBody = `NOTICE: ${workerName}, your ${certName} expires in ${daysUntilExpired} days. Please submit a renewal.`
    }

    // Fire a plain-text email to the SMS gateway
    const { data, error } = await resend.emails.send({
      from: 'Compliance <onboarding@resend.dev>', // Use the sender address you verified with Resend
      to: workerPhone,
      subject: 'Alert', // Gateways often prepend the subject in (parentheses)
      text: textBody, 
    })

    if (error) {
      throw new Error(error.message)
    }

    return { success: true, messageId: data?.id }
  } catch (error: any) {
    console.error("Gateway SMS Error:", error)
    return { success: false, error: error.message }
  }
}