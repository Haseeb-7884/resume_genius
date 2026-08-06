'use client';

import { useState, useRef, useEffect } from 'react';
import { Loader2, Send, Check, X, AlertTriangle, Sparkles } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface PendingAction {
  id: string;
  tool: string;
  args: Record<string, unknown>;
  preview: string | null;
  error: string | null;
  status: 'pending' | 'confirming' | 'confirmed' | 'cancelled' | 'failed';
  result?: string;
}

export default function AdminAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<PendingAction[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pending]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: 'user' as const, content: text }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setNotice(null);

    try {
      const res = await fetch('/api/admin/spark-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();
      setLoading(false);

      if (data.code === 'AI_NOT_CONFIGURED') {
        setNotice(data.assistantText);
        return;
      }
      if (data.error) {
        setNotice(data.error);
        return;
      }
      if (data.assistantText) {
        setMessages((prev) => [...prev, { role: 'assistant', content: data.assistantText }]);
      }
      if (data.pendingActions?.length) {
        setPending((prev) => [
          ...prev,
          ...data.pendingActions.map((a: Omit<PendingAction, 'status'>) => ({ ...a, status: 'pending' as const })),
        ]);
      }
    } catch {
      setLoading(false);
      setNotice('Something went wrong reaching Spark. Try again in a moment.');
    }
  };

  const confirmAction = async (action: PendingAction) => {
    setPending((prev) => prev.map((a) => (a.id === action.id ? { ...a, status: 'confirming' } : a)));
    const res = await fetch('/api/admin/spark-chat/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tool: action.tool, args: action.args }),
    });
    const data = await res.json();
    setPending((prev) =>
      prev.map((a) =>
        a.id === action.id
          ? { ...a, status: data.success ? 'confirmed' : 'failed', result: data.message || data.error }
          : a
      )
    );
  };

  const cancelAction = (action: PendingAction) => {
    setPending((prev) => prev.map((a) => (a.id === action.id ? { ...a, status: 'cancelled' } : a)));
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 lg:py-16 flex flex-col" style={{ minHeight: 'calc(100vh - 2rem)' }}>
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">Spark Assistant</h1>
      <p className="text-sm text-muted mb-8">
        Ask questions or give commands — anything that changes data shows a confirmation card first. Nothing executes straight from a message.
      </p>

      <div className="flex-1 space-y-4 mb-6">
        {messages.length === 0 && pending.length === 0 && (
          <div className="border border-line rounded-2xl p-5 bg-cloud">
            <p className="text-sm text-graphite font-medium mb-2 flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-accent" /> Try asking:</p>
            <ul className="text-sm text-muted space-y-1">
              <li>&quot;How many premium users do we have?&quot;</li>
              <li>&quot;List suspended users&quot;</li>
              <li>&quot;Suspend jane@example.com&quot;</li>
              <li>&quot;Set the executive template's accent color to #14171F&quot;</li>
            </ul>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
              m.role === 'user' ? 'bg-graphite text-white' : 'bg-cloud text-graphite'
            }`}>
              {m.content}
            </div>
          </div>
        ))}

        {pending.map((action) => (
          <div key={action.id} className="border border-amber-200 bg-amber-50 rounded-xl p-4">
            <div className="flex items-start gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-graphite">{action.preview || action.error}</p>
            </div>
            {action.status === 'pending' && !action.error && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => confirmAction(action)}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-graphite text-white hover:bg-accent transition"
                >
                  <Check className="w-3.5 h-3.5" /> Confirm
                </button>
                <button
                  onClick={() => cancelAction(action)}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-line text-muted hover:text-graphite transition"
                >
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              </div>
            )}
            {action.status === 'confirming' && (
              <p className="text-xs text-muted flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Applying…</p>
            )}
            {action.status === 'cancelled' && <p className="text-xs text-muted">Cancelled — nothing changed.</p>}
            {action.status === 'confirmed' && <p className="text-xs text-accent">✓ {action.result}</p>}
            {action.status === 'failed' && <p className="text-xs text-red-600">{action.result}</p>}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" /> Spark is thinking…
          </div>
        )}
        {notice && <p className="text-sm text-muted">{notice}</p>}
        <div ref={bottomRef} />
      </div>

      <div className="flex items-center gap-3 border-t border-line pt-4 sticky bottom-0 bg-white">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          placeholder="Ask Spark or give a command…"
          className="flex-1 px-4 py-3 border border-line rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition"
        />
        <button
          onClick={send}
          disabled={loading || !input.trim()}
          className="flex items-center gap-1.5 px-4 py-3 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
