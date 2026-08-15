'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Sparkles, X, Send, Loader2 } from 'lucide-react';

interface QuickLink {
  key: string;
  label: string;
  href: string;
}

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  links?: QuickLink[];
}

// Site-wide Spark Support widget — floating bubble + panel. Mounted once in
// the root layout (see src/app/layout.tsx) so it persists across
// client-side navigation within the app.
//
// Deliberately does NOT decide "am I logged in, can I see private data"
// itself — it only calls /api/auth/me to pick a cosmetic greeting/label.
// The actual public-vs-authoritative decision, and any real student data,
// comes back from /api/support/chat, which derives it server-side from the
// session cookie. Nothing here can widen what the widget is allowed to see.
export default function SparkSupportWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => setLoggedIn(Boolean(data?.user)))
      .catch(() => setLoggedIn(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, sending]);

  // Lets any other component on the page open this same widget — e.g. the
  // homepage's "Meet Spark" section's CTA — without prop-drilling or a
  // context provider just for one open/close boolean. Anyone can dispatch
  // `window.dispatchEvent(new Event('spark-widget:open'))`.
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('spark-widget:open', handler);
    return () => window.removeEventListener('spark-widget:open', handler);
  }, []);

  // Hidden on admin screens — that surface already has its own, more
  // capable Spark assistant (src/app/api/admin/spark-chat), and mixing the
  // two would be confusing about what each one can actually do.
  if (pathname?.startsWith('/admin')) return null;

  const greeting = loggedIn
    ? "Hi — I'm Spark. Ask me anything about your account, plan, or resumes."
    : "Hi — I'm Spark. Ask me anything about ResumeGenius, plans, or templates.";

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    const nextTurns: ChatTurn[] = [...turns, { role: 'user', content: text }];
    setTurns(nextTurns);
    setInput('');
    setSending(true);
    try {
      const res = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextTurns.map((t) => ({ role: t.role, content: t.content })) }),
      });
      const data = await res.json();
      setTurns((prev) => [...prev, { role: 'assistant', content: data.reply || "I couldn't quite get that — try again?", links: data.links }]);
    } catch {
      setTurns((prev) => [...prev, { role: 'assistant', content: "Something went wrong reaching Spark — try again in a moment." }]);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[340px] sm:w-[380px] h-[480px] bg-white border border-line rounded-2xl shadow-2xl shadow-graphite/20 flex flex-col overflow-hidden animate-fade-up" style={{ animationDuration: '0.2s' }}>
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-line bg-graphite">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white leading-tight">Spark</p>
                <p className="text-[11px] text-white/50 leading-tight">{loggedIn ? 'Your assistant' : 'Support'}</p>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 text-white/60 hover:text-white transition" aria-label="Close chat">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-cloud">
            <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-line text-sm text-graphite leading-relaxed">
              {greeting}
            </div>
            {turns.map((t, i) => (
              <div key={i} className={`flex flex-col ${t.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed ${
                    t.role === 'user'
                      ? 'rounded-2xl rounded-tr-sm bg-graphite text-white'
                      : 'rounded-2xl rounded-tl-sm bg-white border border-line text-graphite'
                  }`}
                >
                  {t.content}
                </div>
                {t.role === 'assistant' && t.links && t.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[85%]">
                    {t.links.map((link) => (
                      <a
                        key={link.key}
                        href={link.href}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-accent/10 text-accent hover:bg-accent/20 transition"
                      >
                        {link.label} →
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white border border-line text-sm text-muted flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="p-3 border-t border-line bg-white flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question…"
              rows={1}
              className="flex-1 resize-none px-3.5 py-2.5 border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition max-h-24"
            />
            <button
              onClick={send}
              disabled={sending || !input.trim()}
              className="p-2.5 bg-graphite text-white rounded-xl hover:bg-accent transition disabled:opacity-40 shrink-0"
              aria-label="Send message"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="w-14 h-14 rounded-full bg-graphite hover:bg-accent transition shadow-2xl shadow-graphite/30 flex items-center justify-center"
        aria-label={open ? 'Close Spark chat' : 'Open Spark chat'}
      >
        {open ? <X className="w-5 h-5 text-white" /> : <Sparkles className="w-5 h-5 text-white" />}
      </button>
    </div>
  );
}
