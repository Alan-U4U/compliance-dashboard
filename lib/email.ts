import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendComplianceAlertProps {
  workerName: string;
  certName: string;
  expirationDate: string;
  adminEmail: string; // The email address receiving the alert
}

export async function sendComplianceAlert({
  workerName,
  certName,
  expirationDate,
  adminEmail,
}: SendComplianceAlertProps) {
  try {
    const data = await resend.emails.send({
      from: 'Compliance Dashboard <onboarding@resend.dev>', // Resend's default test sender
      to: [adminEmail],
      subject: `🚨 Action Required: ${workerName}'s ${certName} Expiring Soon`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #dc2626; margin-top: 0;">Compliance Alert</h2>
          <p>Hello,</p>
          <p>This is an automated notification from your Compliance Dashboard. A field worker's certification requires immediate attention:</p>
          
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Worker:</strong> ${workerName}</p>
            <p style="margin: 5px 0;"><strong>Certificate:</strong> ${certName}</p>
            <p style="margin: 5px 0; color: #dc2626;"><strong>Expiration Date:</strong> ${expirationDate}</p>
          </div>

          <p>Please log in to your dashboard to review and coordinate renewal.</p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #64748b;">Compliance-Tracker-mvp Automated System</p>
        </div>
      `,
    });

    return { success: true, data };
  } catch (error) {
    console.error('Failed to send email:', error);
    return { success: false, error };
  }
}