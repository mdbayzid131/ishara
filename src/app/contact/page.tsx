'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Headphones, Phone, Mail, Truck, ArrowUpRight, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import PageIntro from '@/components/layout/PageIntro';
import { useStore } from '@/context/StoreContext';

export default function ContactPage() {
  const { settings } = useStore();
  const [prepared, setPrepared] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [sendError, setSendError] = useState('');
  const phone = settings.phone.replace(/\D/g, '').replace(/^0/, '880');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || ''),
      phone: String(data.get('phone') || ''),
      email: String(data.get('email') || ''),
      subject: String(data.get('subject') || ''),
      message: String(data.get('message') || ''),
    };

    const body = `Name: ${payload.name}\nPhone: ${payload.phone}\nReply email: ${payload.email}\n\n${payload.message}`;
    const mailtoUrl = `mailto:${settings.supportEmail}?subject=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(body)}`;

    setIsSending(true);
    setSendError('');
    setSentSuccess(false);
    setPrepared('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const resData = await res.json();
      if (res.ok && resData.success) {
        setSentSuccess(true);
        form.reset();
        return;
      }
      setPrepared(mailtoUrl);
      setSendError(resData.error || 'Could not send directly. Please use email or WhatsApp below.');
    } catch {
      setPrepared(mailtoUrl);
      setSendError('Network issue. Please use your email app or WhatsApp below.');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="reference-page contact-reference">
      <PageIntro
        page="Contact us"
        eyebrow="GET IN TOUCH"
        title="A question?"
        accent="We’re here to help."
        description="Need help with a product, delivery, or your order? Message or WhatsApp the Ishara team."
        image="/images/editorial/beauty-campaign.webp"
      />

      <div className="contact-layout">
        <aside className="support-stack">
          <article className="reference-card support-card">
            <span className="support-icon"><Headphones size={24} /></span>
            <div>
              <h2>Customer support</h2>
              <p>Product questions, order enquiries and help finding your next favourite.</p>
              <span className="support-caption">Here for your everyday questions.</span>
            </div>
          </article>

          <article className="reference-card support-card">
            <span className="support-icon"><Phone size={22} /></span>
            <div>
              <h2>Phone & WhatsApp</h2>
              <a href={`tel:${settings.phone.replace(/[^+0-9]/g, '')}`}>{settings.phone}</a>
              <p>Prefer a message? Start a chat with our team.</p>
              <a className="support-inline-link" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
                Open WhatsApp <ArrowUpRight size={14} />
              </a>
            </div>
          </article>

          <article className="reference-card support-card">
            <span className="support-icon"><Mail size={22} /></span>
            <div>
              <h2>Email us</h2>
              <a href={`mailto:${settings.supportEmail}`}>{settings.supportEmail}</a>
              <p>Please include your order number if you’re asking about a purchase.</p>
            </div>
          </article>

          <article className="reference-card support-card">
            <span className="support-icon"><Truck size={22} /></span>
            <div>
              <h2>Following your order?</h2>
              <p>Find the latest status with your order number and mobile number.</p>
              <Link href="/track-order" className="support-inline-link">
                Track an order <ArrowUpRight size={14} />
              </Link>
            </div>
          </article>
        </aside>

        <section className="reference-card contact-form-card">
          <span className="intro-label"><Mail size={12} />MESSAGE US</span>
          {sentSuccess ? (
            <div className="py-8 space-y-4" role="status">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 size={24} />
              </div>
              <h2>Message sent successfully!</h2>
              <p>
                Thank you for reaching out. Our team has received your message and will get back to you soon via email, phone, or WhatsApp.
              </p>
              <button
                type="button"
                className="studio-button"
                onClick={() => {
                  setSentSuccess(false);
                  setSendError('');
                  setPrepared('');
                }}
              >
                Send another message
              </button>
            </div>
          ) : (
            <>
              <h2>Let’s start a conversation.</h2>
              <p>Fill out the form below to send a message directly to our team.</p>

              <form onSubmit={handleSubmit} onChange={() => { setPrepared(''); setSendError(''); }}>
                <div className="contact-fields">
                  <label>
                    Full name <span>*</span>
                    <input name="name" autoComplete="name" required minLength={2} placeholder="Your full name" />
                  </label>
                  <label>
                    Phone number
                    <input name="phone" autoComplete="tel" type="tel" placeholder="01711223344" />
                  </label>
                  <label>
                    Email address
                    <input name="email" autoComplete="email" type="email" placeholder="you@example.com" />
                  </label>
                  <label>
                    Subject <span>*</span>
                    <select name="subject" required defaultValue="">
                      <option value="" disabled>Select a topic</option>
                      <option value="Product enquiry">Product enquiry</option>
                      <option value="Order & delivery">Order & delivery</option>
                      <option value="Returns & exchanges">Returns & exchanges</option>
                      <option value="Something else">Something else</option>
                    </select>
                  </label>
                </div>

                <label>
                  Your message <span>*</span>
                  <textarea
                    name="message"
                    required
                    minLength={5}
                    rows={6}
                    placeholder="How can we help? Include your order number if you have one."
                  />
                </label>

                <button className="studio-button" type="submit" disabled={isSending}>
                  <Send size={15} />
                  {isSending ? 'Sending...' : 'Send message'}
                </button>

                {sendError && (
                  <div className="prepared-message space-y-2" role="alert">
                    <p className="flex items-center gap-1.5 text-rose-700"><AlertCircle size={15} />{sendError}</p>
                    {prepared && (
                      <a href={prepared} className="support-inline-link">
                        Open email app to send <ArrowUpRight size={15} />
                      </a>
                    )}
                  </div>
                )}
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
