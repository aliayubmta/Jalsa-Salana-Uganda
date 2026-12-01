import { Resend } from 'resend';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function sendRegistrationConfirmationEmail(params: {
  to: string;
  fullName: string;
  referenceCode: string;
  editionTitle: string;
  registrationType: string;
  participantScope: string;
  passUrl: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY not configured' };
  }

  const from = process.env.EMAIL_FROM || 'Jalsa Salana Uganda <onboarding@resend.dev>';
  const resend = new Resend(apiKey);

  try {
    await resend.emails.send({
      from,
      to: params.to,
      subject: `Registration Received — ${params.editionTitle} (${params.referenceCode})`,
      html: `
        <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; color: #172A26; background: #F7F4EA; padding: 32px; border: 1px solid #C5A24F;">
          <p style="font-size: 12px; letter-spacing: 0.15em; text-transform: uppercase; color: #0B5944; margin: 0 0 8px;">Ahmadiyya Muslim Community Uganda</p>
          <h1 style="font-size: 26px; color: #063C30; margin: 0 0 16px;">${escapeHtml(params.editionTitle)}</h1>
          <p style="font-family: sans-serif; font-size: 15px; line-height: 1.6;">Assalamu Alaikum ${escapeHtml(params.fullName)},</p>
          <p style="font-family: sans-serif; font-size: 15px; line-height: 1.6;">
            Thank you for registering for ${escapeHtml(params.editionTitle)}. Your registration has been securely recorded.
          </p>
          <div style="background: #FFFFFF; padding: 20px; border: 1px solid #E7EEE8; margin: 20px 0;">
            <p style="font-family: monospace; font-size: 13px; color: #0B5944; margin: 0 0 6px;">REFERENCE CODE</p>
            <p style="font-family: monospace; font-size: 22px; font-weight: bold; color: #063C30; margin: 0 0 12px;">${escapeHtml(params.referenceCode)}</p>
            <p style="font-family: sans-serif; font-size: 13px; color: #172A26; margin: 0;">
              Type: ${escapeHtml(params.registrationType)} · Scope: ${escapeHtml(params.participantScope)}
            </p>
          </div>
          <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6;">
            View and print your QR-coded registration pass anytime at:<br/>
            <a href="${escapeHtml(params.passUrl)}" style="color: #0B5944;">${escapeHtml(params.passUrl)}</a>
          </p>
        </div>
      `,
    });
    return { sent: true };
  } catch (error) {
    console.error('Resend email failed:', error);
    return { sent: false, reason: 'Email delivery failed' };
  }
}
