'use client';

import { useEffect, useState } from 'react';
import { Loader2, Check } from 'lucide-react';

type HeroVariant = 'old' | 'new';

export default function AdminHomepagePage() {
  const [variant, setVariant] = useState<HeroVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/site-settings')
      .then((res) => res.json())
      .then((data) => { setVariant(data.heroVariant === 'old' ? 'old' : 'new'); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const choose = async (next: HeroVariant) => {
    if (next === variant || saving) return;
    setSaving(true);
    setError(null);
    const res = await fetch('/api/admin/site-settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ heroVariant: next }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) { setError(data.error || 'Something went wrong'); return; }
    setVariant(data.heroVariant);
    setSavedAt(Date.now());
  };

  if (loading || !variant) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-accent" /></div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-2">Homepage</h1>
      <p className="text-sm text-muted mb-8 max-w-xl">
        Switch which navbar and hero section show on the live homepage. Whichever one isn&apos;t selected stays fully in place in the codebase — this only controls which one renders, nothing is removed.
      </p>

      {error && <div className="mb-6 px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm max-w-md">{error}</div>}

      <div className="border border-line rounded-2xl p-5 max-w-md">
        <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-3">HERO &amp; NAVBAR VERSION</label>
        <div className="flex gap-2">
          {(['old', 'new'] as const).map((v) => (
            <button
              key={v}
              onClick={() => choose(v)}
              disabled={saving}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium capitalize transition disabled:opacity-50 ${
                variant === v ? 'bg-graphite text-white' : 'border border-line text-muted hover:text-graphite'
              }`}
            >
              {saving && variant !== v ? null : v === variant && <Check className="w-3.5 h-3.5" />}
              {v === 'old' ? 'Original' : 'New'}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted mt-3">
          {variant === 'new'
            ? 'Live: the redesigned hero and simplified navbar.'
            : 'Live: the original hero and navbar.'}
        </p>
        {savedAt && (
          <p className="flex items-center gap-1.5 text-xs text-accent mt-2">
            <Check className="w-3.5 h-3.5" /> Saved — updated on the homepage immediately.
          </p>
        )}
      </div>
    </div>
  );
}
