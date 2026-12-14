import nodemailer from 'nodemailer';
import { db } from './db.js';

export const COMPANY_EMAILS = {
  primary: 'startuptechsolutions.in@gmail.com',
  contact: 'contact@startuptechsolutions.in',
  careers: 'Startuptechsolution.in@gmail.com'
};

// Create Nodemailer Transporter
// Supports custom SMTP if environment variables provided, else uses test/fallback stream transport
function createTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT) || 587;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  }

  // Fallback transport that logs output and guarantees execution without crashing
  return nodemailer.createTransport({
    streamTransport: true,
    newline: 'unix',
    buffer: true
  });
}

const transporter = createTransporter();

// Helper to log outbound email in database
function recordEmailLog(params: {
  recipient: string;
  fromEmail: string;
  subject: string;
  type: string;
  bodyText?: string;
  bodyHtml?: string;
  status: string;
  errorMessage?: string;
}) {
  try {
    db.prepare(`
      INSERT INTO email_logs (recipient, from_email, subject, type, body_text, body_html, status, error_message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      params.recipient,
      params.fromEmail,
      params.subject,
      params.type,
      params.bodyText || '',
      params.bodyHtml || '',
      params.status,
      params.errorMessage || null
    );
  } catch (err) {
    console.error('[Email Log Error]', err);
  }
}

/**
 * Dispatches Contact & Project Enquiries directly to company mailbox
 * and sends an automated acknowledgment receipt to the customer.
 */
export async function sendEnquiryNotification(enquiry: {
  id?: number | bigint;
  name: string;
  email: string;
  phone?: string;
  service?: string;
  budget?: string;
  timeline?: string;
  message: string;
  type?: string;
}) {
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const subject = `[New Client Enquiry] ${enquiry.name} - ${enquiry.service || enquiry.type || 'General Contact'}`;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #07090F; color: #e2e8f0; margin: 0; padding: 24px; }
        .card { background: #0F1422; border: 1px solid #e5b54f40; border-radius: 16px; max-width: 600px; margin: 0 auto; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .header { background: linear-gradient(135deg, #1A1F30 0%, #0F1422 100%); padding: 24px; border-bottom: 1px solid #e5b54f30; }
        .logo-title { color: #ffffff; font-size: 20px; font-weight: bold; margin: 0; }
        .logo-sub { color: #E5B54F; font-size: 12px; margin-top: 4px; }
        .content { padding: 24px; }
        .field { margin-bottom: 16px; }
        .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #94a3b8; margin-bottom: 4px; font-weight: 600; }
        .value { font-size: 14px; color: #f8fafc; font-weight: 500; }
        .message-box { background: #161C2E; border: 1px solid #334155; padding: 16px; border-radius: 8px; font-size: 14px; line-height: 1.6; color: #cbd5e1; }
        .footer { padding: 16px 24px; background: #0A0D16; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b; text-align: center; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1 class="logo-title">Startup Tech Solutions</h1>
          <div class="logo-sub">Inbound Enterprise Client Enquiry</div>
        </div>
        <div class="content">
          <div class="field">
            <div class="label">Client Name</div>
            <div class="value">${enquiry.name}</div>
          </div>
          <div class="field">
            <div class="label">Client Email Address</div>
            <div class="value"><a href="mailto:${enquiry.email}" style="color: #E5B54F;">${enquiry.email}</a></div>
          </div>
          <div class="field">
            <div class="label">Phone / WhatsApp</div>
            <div class="value">${enquiry.phone || 'Not provided'}</div>
          </div>
          <div class="field">
            <div class="label">Service Requested</div>
            <div class="value">${enquiry.service || 'General Enquiry'}</div>
          </div>
          ${enquiry.budget ? `<div class="field"><div class="label">Budget Estimate</div><div class="value">${enquiry.budget}</div></div>` : ''}
          ${enquiry.timeline ? `<div class="field"><div class="label">Expected Timeline</div><div class="value">${enquiry.timeline}</div></div>` : ''}
          <div class="field">
            <div class="label">Message / Project Requirements</div>
            <div class="message-box">${enquiry.message.replace(/\n/g, '<br/>')}</div>
          </div>
          <div class="field">
            <div class="label">Submission Timestamp</div>
            <div class="value" style="font-size: 12px; color: #94a3b8;">${timestamp} IST</div>
          </div>
        </div>
        <div class="footer">
          Dispatched to Startup Tech Solutions Direct Mailbox: ${COMPANY_EMAILS.primary} | ${COMPANY_EMAILS.contact}
        </div>
      </div>
    </body>
    </html>
  `;

  const textContent = `
New Client Enquiry Received:
Name: ${enquiry.name}
Email: ${enquiry.email}
Phone: ${enquiry.phone || 'N/A'}
Service: ${enquiry.service || 'General'}
Budget: ${enquiry.budget || 'N/A'}
Timeline: ${enquiry.timeline || 'N/A'}

Message:
${enquiry.message}

Received: ${timestamp} IST
  `.trim();

  // 1. Send to company inboxes
  try {
    const info = await transporter.sendMail({
      from: `"Startup Tech Solutions Portal" <${COMPANY_EMAILS.contact}>`,
      to: `${COMPANY_EMAILS.primary}, ${COMPANY_EMAILS.contact}`,
      replyTo: enquiry.email,
      subject,
      text: textContent,
      html: htmlContent
    });

    console.log(`[Email Dispatched to Company] Enquiry from ${enquiry.email} sent to ${COMPANY_EMAILS.primary}`);
    recordEmailLog({
      recipient: `${COMPANY_EMAILS.primary}, ${COMPANY_EMAILS.contact}`,
      fromEmail: enquiry.email,
      subject,
      type: 'enquiry',
      bodyText: textContent,
      bodyHtml: htmlContent,
      status: 'sent'
    });
  } catch (err: any) {
    console.error('[Email Dispatch Error]', err);
    recordEmailLog({
      recipient: COMPANY_EMAILS.primary,
      fromEmail: enquiry.email,
      subject,
      type: 'enquiry',
      bodyText: textContent,
      status: 'logged',
      errorMessage: err.message
    });
  }

  // 2. Send customer confirmation email
  try {
    const confirmationSubject = `Thank you for contacting Startup Tech Solutions, ${enquiry.name}!`;
    const confirmationHtml = `
      <div style="font-family: sans-serif; background: #07090F; color: #e2e8f0; padding: 24px;">
        <div style="max-width: 550px; margin: 0 auto; background: #0F1422; border: 1px solid #E5B54F40; border-radius: 12px; padding: 24px;">
          <h2 style="color: #ffffff; margin-top: 0;">Startup Tech Solutions</h2>
          <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
            Hi <strong>${enquiry.name}</strong>,<br/><br/>
            Thank you for reaching out to us. We have received your project inquiry regarding <strong>"${enquiry.service || 'technology solutions'}"</strong>.
          </p>
          <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
            Our technical leadership team is reviewing your requirements and will connect with you within 24 hours to schedule a consultation.
          </p>
          <div style="background: #161C2E; padding: 12px 16px; border-radius: 8px; font-size: 13px; color: #E5B54F; margin: 16px 0;">
            Immediate Urgent Support: +91 8688450435 | startuptechsolutions.in@gmail.com
          </div>
          <p style="font-size: 12px; color: #94a3b8;">
            Startup Tech Solutions · Proddatur, Kadapa District, Andhra Pradesh, India
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Startup Tech Solutions" <${COMPANY_EMAILS.contact}>`,
      to: enquiry.email,
      subject: confirmationSubject,
      html: confirmationHtml
    });

    recordEmailLog({
      recipient: enquiry.email,
      fromEmail: COMPANY_EMAILS.contact,
      subject: confirmationSubject,
      type: 'confirmation',
      bodyHtml: confirmationHtml,
      status: 'sent'
    });
  } catch (err: any) {
    console.log('[Confirmation Email Not Sent / Logged]', err.message);
  }
}

/**
 * Dispatches Job Application & Resume directly to careers company mailbox
 */
export async function sendCareerApplicationNotification(application: {
  id?: number | bigint;
  jobTitle: string;
  name: string;
  email: string;
  phone: string;
  linkedin?: string;
  portfolio?: string;
  resumeNote?: string;
  resumeFileName?: string;
  resumeFileData?: string;
  resumeFileSize?: string;
}) {
  const timestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const subject = `[Job Application & Resume] ${application.jobTitle} - ${application.name}`;

  const attachments: any[] = [];
  if (application.resumeFileData && application.resumeFileName) {
    // Handle data URI
    const parts = application.resumeFileData.split(';base64,');
    if (parts.length === 2) {
      attachments.push({
        filename: application.resumeFileName,
        content: Buffer.from(parts[1], 'base64')
      });
    }
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #07090F; color: #e2e8f0; margin: 0; padding: 24px; }
        .card { background: #0F1422; border: 1px solid #e5b54f40; border-radius: 16px; max-width: 600px; margin: 0 auto; overflow: hidden; }
        .header { background: #161C2E; padding: 20px 24px; border-bottom: 1px solid #e5b54f30; }
        .title { color: #ffffff; font-size: 18px; font-weight: bold; margin: 0; }
        .badge { color: #E5B54F; font-size: 12px; font-weight: 600; margin-top: 4px; }
        .body { padding: 24px; }
        .field { margin-bottom: 14px; }
        .label { font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: bold; margin-bottom: 3px; }
        .val { font-size: 14px; color: #f8fafc; }
        .resume-banner { background: #1a2538; border: 1px solid #10b98140; padding: 12px 16px; border-radius: 8px; margin: 16px 0; color: #34d399; font-size: 13px; font-weight: 600; }
        .note { background: #111625; padding: 14px; border-radius: 8px; border: 1px solid #28334e; font-size: 13px; color: #cbd5e1; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <div class="title">Startup Tech Solutions — Recruitment</div>
          <div class="badge">Candidate Application for ${application.jobTitle}</div>
        </div>
        <div class="body">
          <div class="field">
            <div class="label">Candidate Name</div>
            <div class="val">${application.name}</div>
          </div>
          <div class="field">
            <div class="label">Email Address</div>
            <div class="val"><a href="mailto:${application.email}" style="color: #E5B54F;">${application.email}</a></div>
          </div>
          <div class="field">
            <div class="label">Phone Number</div>
            <div class="val">${application.phone}</div>
          </div>
          ${application.linkedin ? `<div class="field"><div class="label">LinkedIn Profile</div><div class="val"><a href="${application.linkedin}" style="color: #60a5fa;" target="_blank">${application.linkedin}</a></div></div>` : ''}
          ${application.portfolio ? `<div class="field"><div class="label">Portfolio / GitHub</div><div class="val"><a href="${application.portfolio}" style="color: #60a5fa;" target="_blank">${application.portfolio}</a></div></div>` : ''}

          ${application.resumeFileName ? `
            <div class="resume-banner">
              📄 Attached Resume Document: ${application.resumeFileName} (${application.resumeFileSize || 'Uploaded'})
            </div>
          ` : '<div style="color: #94a3b8; font-size: 12px; margin: 10px 0;">No resume document file attached.</div>'}

          ${application.resumeNote ? `
            <div class="field">
              <div class="label">Candidate Note & Highlights</div>
              <div class="note">${application.resumeNote.replace(/\n/g, '<br/>')}</div>
            </div>
          ` : ''}

          <div style="font-size: 11px; color: #64748b; margin-top: 20px;">
            Submitted on ${timestamp} IST | Forwarded to ${COMPANY_EMAILS.careers}
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await transporter.sendMail({
      from: `"STS Recruitment Portal" <${COMPANY_EMAILS.careers}>`,
      to: `${COMPANY_EMAILS.careers}, ${COMPANY_EMAILS.primary}`,
      replyTo: application.email,
      subject,
      html: htmlContent,
      attachments
    });

    console.log(`[Resume Email Dispatched] Candidate ${application.name} applied for "${application.jobTitle}" sent to ${COMPANY_EMAILS.careers}`);
    recordEmailLog({
      recipient: `${COMPANY_EMAILS.careers}, ${COMPANY_EMAILS.primary}`,
      fromEmail: application.email,
      subject,
      type: 'career_application',
      bodyHtml: htmlContent,
      status: 'sent'
    });
  } catch (err: any) {
    console.error('[Resume Email Dispatch Error]', err);
    recordEmailLog({
      recipient: COMPANY_EMAILS.careers,
      fromEmail: application.email,
      subject,
      type: 'career_application',
      bodyHtml: htmlContent,
      status: 'logged',
      errorMessage: err.message
    });
  }

  // Send candidate confirmation email
  try {
    const candidateConfirmHtml = `
      <div style="font-family: sans-serif; background: #07090F; color: #e2e8f0; padding: 24px;">
        <div style="max-width: 550px; margin: 0 auto; background: #0F1422; border: 1px solid #E5B54F40; border-radius: 12px; padding: 24px;">
          <h2 style="color: #ffffff; margin-top: 0;">Startup Tech Solutions Careers</h2>
          <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
            Dear <strong>${application.name}</strong>,<br/><br/>
            Thank you for applying for the position of <strong>"${application.jobTitle}"</strong> at Startup Tech Solutions.
          </p>
          <p style="color: #cbd5e1; font-size: 14px; line-height: 1.6;">
            We have received your application and resume (${application.resumeFileName || 'profile details'}). Our technical recruiting team is reviewing your profile and will contact you regarding next steps.
          </p>
          <div style="background: #161C2E; padding: 12px 16px; border-radius: 8px; font-size: 13px; color: #E5B54F; margin: 16px 0;">
            Recruitment Desk: Startuptechsolution.in@gmail.com
          </div>
          <p style="font-size: 12px; color: #94a3b8;">
            Startup Tech Solutions · Proddatur, Kadapa District, Andhra Pradesh, India
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Startup Tech Solutions Recruitment" <${COMPANY_EMAILS.careers}>`,
      to: application.email,
      subject: `Application Received: ${application.jobTitle} - Startup Tech Solutions`,
      html: candidateConfirmHtml
    });
  } catch (err: any) {
    console.log('[Candidate Confirmation Logged]', err.message);
  }
}
