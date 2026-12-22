import { type FormEvent, useState } from 'react';
import { BookOpen, Check, ChevronDown, LifeBuoy, Send } from 'lucide-react';
import {
  formatTimestamp,
  LIMITS,
  type SupportTicket,
  TICKET_CATEGORIES,
  type TicketCategory,
} from '../types/stock';

interface SupportViewProps {
  tickets: SupportTicket[];
  onSubmitTicket: (subject: string, category: TicketCategory, message: string) => Promise<void>;
  onResolveTicket: (ticketId: string) => Promise<void>;
}

const TUTORIALS = [
  {
    title: '01. Set up your product catalog',
    summary:
      'Open Inventory and add each SKU with its selling price, unit cost, current quantity, and minimum reorder threshold. Unit cost unlocks gross profit and margin tracking across Sales Insights.',
  },
  {
    title: '02. Log daily sales transactions',
    summary:
      'Use Record Sale from the top bar or Sales tab. Every completed sale automatically deducts stock from the matched SKU inside an atomic update and logs a low-stock alert if stock hits its threshold.',
  },
  {
    title: '03. Configure low-stock alert channels',
    summary:
      'Visit Alerts to set your preferred email or SMS notification address and frequency. Use Copy Order List to paste a formatted restock list straight into a supplier email.',
  },
  {
    title: '04. Review velocity & restock math',
    summary:
      'Insights computes daily sales velocity over the last 30 days, estimates Days of Cover per SKU, and flags Critical vs Reorder Soon items with one-click Restock to Target.',
  },
];

const FAQS = [
  {
    q: 'What happens if I void a recorded sale?',
    a: 'When you void a sale from the Sales tab, you can optionally check "Return units back to inventory stock" so your shelf count updates immediately alongside removing the transaction.',
  },
  {
    q: 'How are restocking quantities calculated?',
    a: 'StockSense targets whichever is larger: 30 days of current sales velocity or twice your reorder threshold (with at least a 10-unit buffer). Suggested Order Qty is the difference between that target and current stock.',
  },
  {
    q: 'Are my email and SMS alerts sent automatically?',
    a: 'Alert events are automatically created and stored in your account log whenever stock hits or drops below a threshold. Live external delivery via email or SMS requires connecting a provider like SendGrid or Twilio to a server webhook.',
  },
  {
    q: 'Can I export my records for accounting?',
    a: 'Yes. Both the Inventory, Sales, and Insights Restocking views include one-click Export CSV buttons that respect your active filters.',
  },
];

export function SupportView({ tickets, onSubmitTicket, onResolveTicket }: SupportViewProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Inventory');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (subject.trim().length < LIMITS.TICKET_SUBJECT_MIN) {
      setError('Please enter a subject of at least 3 characters.');
      return;
    }
    if (message.trim().length < LIMITS.TICKET_MESSAGE_MIN) {
      setError('Please describe your question or feedback in at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitTicket(subject, category, message);
      setSubject('');
      setMessage('');
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Quick Start Guide + FAQ */}
      <div className="lg:col-span-7 space-y-6">
        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.08]">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">Quick-Start Guide</h2>
          </div>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {TUTORIALS.map((t) => (
              <div
                key={t.title}
                className="rounded-lg border border-white/[0.06] bg-[#090D14] p-4"
              >
                <h3 className="text-sm font-semibold text-gray-100">{t.title}</h3>
                <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">{t.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.08]">
            <h2 className="font-display text-base font-semibold text-white">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-white/[0.02] cursor-pointer"
                  >
                    <span className="text-sm font-medium text-gray-100">{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-gray-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-xs text-gray-400 leading-relaxed">{faq.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 5 cols: Support & Feedback Ticket Form + History */}
      <div className="lg:col-span-5 space-y-6">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-white/[0.08] bg-[#0F1520] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-white/[0.08]">
            <LifeBuoy className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Support &amp; Feedback
            </h2>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              {error}
            </div>
          )}
          {submitted && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <Check className="h-4 w-4 shrink-0" />
              Request submitted and saved to your ticket history.
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TicketCategory)}
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 focus:border-emerald-500 focus:outline-none"
            >
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">Subject *</label>
            <input
              type="text"
              required
              maxLength={LIMITS.TICKET_SUBJECT_MAX}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short summary of your issue or idea"
              className="w-full h-10 rounded-lg border border-white/10 bg-[#090D14] px-3 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">Details *</label>
            <textarea
              rows={4}
              required
              maxLength={LIMITS.TICKET_MESSAGE_MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share what happened, steps to reproduce, or what feature would help your shop..."
              className="w-full rounded-lg border border-white/10 bg-[#090D14] px-3 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-60 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>

        <div className="rounded-xl border border-white/[0.08] bg-[#0F1520] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.08]">
            <h3 className="font-display text-sm font-semibold text-white">Your Recent Tickets</h3>
          </div>
          {tickets.length === 0 ? (
            <p className="p-6 text-center text-xs text-gray-400">No support tickets submitted yet.</p>
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {tickets.map((t) => (
                <li key={t.id} className="px-5 py-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-gray-100 leading-snug">{t.subject}</p>
                    <span
                      className={`text-xs font-medium shrink-0 capitalize ${
                        t.status === 'resolved' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {t.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 line-clamp-2">{t.message}</p>
                  <div className="flex items-center justify-between pt-1 text-[11px] text-gray-500">
                    <span>
                      {t.category} · {formatTimestamp(t.createdAt)}
                    </span>
                    {t.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => onResolveTicket(t.id)}
                        className="text-emerald-400 hover:text-emerald-300 cursor-pointer"
                      >
                        Close ticket
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
