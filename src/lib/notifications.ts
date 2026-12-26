interface OrderNotificationItem {
  title: string;
  variantName?: string;
  quantity: number;
  price: number;
}

export interface OrderNotificationPayload {
  orderNumber: string;
  status: string;
  totalAmount: number;
  subtotal: number;
  deliveryFee: number;
  discount?: number;
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    deliveryZoneName?: string;
    notes?: string;
  };
  items: OrderNotificationItem[];
  courier?: {
    provider?: string;
    trackingCode?: string;
  };
}

export interface ContactNotificationPayload {
  name: string;
  phone?: string;
  email?: string;
  subject: string;
  message: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendTelegramMessage(htmlText: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) {
      console.error('Telegram notification failed:', await res.text());
    }
  } catch (err) {
    console.error('Telegram notification error:', err);
  }
}

async function sendResendEmail(to: string, subject: string, html: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return;

  const from = process.env.EMAIL_FROM || 'Ishara <onboarding@resend.dev>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    if (!res.ok) {
      console.error('Resend email failed:', await res.text());
    }
  } catch (err) {
    console.error('Resend email error:', err);
  }
}

export async function notifyNewOrder(order: OrderNotificationPayload): Promise<void> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.isharashop.com';
  const itemsLines = order.items
    .map(
      (item) =>
        `• ${escapeHtml(item.title)}${item.variantName ? ` (${escapeHtml(item.variantName)})` : ''} × ${item.quantity} — ৳${(item.price * item.quantity).toLocaleString()}`
    )
    .join('\n');

  const telegramText = [
    `🛍️ <b>New Order: #${escapeHtml(order.orderNumber)}</b>`,
    `👤 <b>Customer:</b> ${escapeHtml(order.customer.name)}`,
    `📞 <b>Phone:</b> ${escapeHtml(order.customer.phone)}`,
    `📍 <b>Address:</b> ${escapeHtml(order.customer.address)}${order.customer.deliveryZoneName ? ` (${escapeHtml(order.customer.deliveryZoneName)})` : ''}`,
    order.customer.notes ? `📝 <b>Note:</b> ${escapeHtml(order.customer.notes)}` : '',
    '',
    `<b>Items:</b>`,
    itemsLines,
    '',
    `💰 <b>Total (COD):</b> ৳${order.totalAmount.toLocaleString()}`,
    `🔗 <a href="${siteUrl}/admin/orders">Open Admin Orders</a>`,
  ]
    .filter(Boolean)
    .join('\n');

  await sendTelegramMessage(telegramText);
}

export async function notifyOrderStatusChange(
  order: OrderNotificationPayload,
  previousStatus: string
): Promise<void> {
  if (!order.customer.email || order.status === previousStatus) return;
  if (order.status !== 'confirmed') return;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.isharashop.com';

  await sendResendEmail(
    order.customer.email,
    `Order Confirmed #${order.orderNumber} — Ishara`,
    `<div style="font-family:sans-serif;line-height:1.6;color:#1b1718">
      <h2>Your Order #${escapeHtml(order.orderNumber)} is Confirmed!</h2>
      <p>Hi ${escapeHtml(order.customer.name)}, thank you for shopping with Ishara. Your Cash on Delivery order has been confirmed and is being prepared for dispatch.</p>
      <p><strong>Total Payable on Delivery:</strong> ৳${order.totalAmount.toLocaleString()}</p>
      <p>Track your order anytime at <a href="${siteUrl}/track-order">${siteUrl}/track-order</a>.</p>
      <p style="color:#6c6163;font-size:12px">— Ishara Bangladesh</p>
    </div>`
  );
}

export async function notifyNewContactMessage(msg: ContactNotificationPayload): Promise<void> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.isharashop.com';
  const telegramText = [
    `✉️ <b>New Contact Message</b>`,
    `👤 <b>Name:</b> ${escapeHtml(msg.name)}`,
    msg.phone ? `📞 <b>Phone:</b> ${escapeHtml(msg.phone)}` : '',
    msg.email ? `📧 <b>Email:</b> ${escapeHtml(msg.email)}` : '',
    `🏷️ <b>Subject:</b> ${escapeHtml(msg.subject)}`,
    `💬 <b>Message:</b>\n${escapeHtml(msg.message)}`,
    `🔗 <a href="${siteUrl}/admin/messages">View in Admin</a>`,
  ]
    .filter(Boolean)
    .join('\n');

  await sendTelegramMessage(telegramText);
}

export async function sendContactReplyEmail(params: {
  to: string;
  customerName: string;
  subject: string;
  replyText: string;
  originalMessage: string;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, error: 'RESEND_API_KEY is not configured.' };
  }
  const from = process.env.EMAIL_FROM || 'Ishara <onboarding@resend.dev>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Re: ${params.subject} — Ishara Support`,
        html: `<div style="font-family:sans-serif;line-height:1.6;color:#1b1718">
          <p>Hi ${escapeHtml(params.customerName)},</p>
          <p style="white-space:pre-wrap">${escapeHtml(params.replyText)}</p>
          <hr style="border:none;border-top:1px solid #e7d8d8;margin:20px 0" />
          <p style="color:#6c6163;font-size:12px">Your original message:</p>
          <blockquote style="margin:8px 0;padding:10px 14px;background:#faf6f5;border-left:3px solid #9e324a;color:#6c6163;font-size:13px">${escapeHtml(params.originalMessage)}</blockquote>
          <p style="color:#6c6163;font-size:12px">— Ishara Customer Support</p>
        </div>`,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error('Contact reply Resend failed:', errText);
      return { sent: false, error: 'Email service rejected the request.' };
    }
    return { sent: true };
  } catch (err) {
    console.error('Contact reply email error:', err);
    return { sent: false, error: 'Failed to connect to email service.' };
  }
}

export async function sendOtpEmail(params: {
  to: string;
  name: string;
  otp: string;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, error: 'Email service is not configured.' };
  }
  const from = process.env.EMAIL_FROM || 'Ishara <onboarding@resend.dev>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `${params.otp} is your Ishara verification code`,
        html: `<div style="font-family:sans-serif;line-height:1.6;color:#1b1718;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e7d8d8;border-radius:16px">
          <h2 style="margin-top:0;color:#9e324a">Verify your email</h2>
          <p>Hi ${escapeHtml(params.name)},</p>
          <p>Use the 6-digit code below to verify your Ishara account. This code expires in <strong>10 minutes</strong>.</p>
          <div style="margin:24px 0;padding:16px;text-align:center;background:#faf6f5;border:1px solid #e7d8d8;border-radius:12px;font-size:28px;font-weight:700;letter-spacing:8px;color:#1b1718">${escapeHtml(params.otp)}</div>
          <p style="color:#6c6163;font-size:12px">If you did not request this code, you can safely ignore this email.</p>
          <p style="color:#6c6163;font-size:12px">— Ishara Bangladesh</p>
        </div>`,
      }),
    });
    if (!res.ok) {
      console.error('OTP email Resend failed:', await res.text());
      return { sent: false, error: 'Could not send verification email.' };
    }
    return { sent: true };
  } catch (err) {
    console.error('OTP email error:', err);
    return { sent: false, error: 'Failed to connect to email service.' };
  }
}
