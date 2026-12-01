export interface WhatsAppEnquiryParams {
  name: string;
  email?: string;
  phone?: string;
  service?: string;
  budget?: string;
  timeline?: string;
  message?: string;
}

export const COMPANY_WHATSAPP_NUMBER = '918688450435'; // +91 8688450435

export function triggerWhatsAppEnquiry(data: WhatsAppEnquiryParams) {
  const lines = [
    `*Startup Tech Solutions - Project Enquiry*`,
    ``,
    `*Client Name:* ${data.name || 'Not provided'}`,
    `*Email:* ${data.email || 'Not provided'}`,
    `*Phone:* ${data.phone || 'Not provided'}`,
    `*Service Requested:* ${data.service || 'General Consultation'}`,
  ];

  if (data.budget) {
    lines.push(`*Budget Target:* ${data.budget}`);
  }
  if (data.timeline) {
    lines.push(`*Expected Timeline:* ${data.timeline}`);
  }
  if (data.message) {
    lines.push(``, `*Project Scope / Message:*`, data.message);
  }

  const text = lines.join('\n');
  const encodedText = encodeURIComponent(text);
  const waUrl = `https://wa.me/${COMPANY_WHATSAPP_NUMBER}?text=${encodedText}`;
  window.open(waUrl, '_blank');
}
