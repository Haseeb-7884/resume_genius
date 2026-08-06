'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') || '';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      setLoading(false);
      setError(data.error || 'Login failed');
      return;
    }

    // Login response doesn't include role — check it via /api/auth/me
    // so admins land on /admin instead of the regular resume dashboard.
    const me = await fetch('/api/auth/me').then((r) => r.json());
    setLoading(false);

    if (me?.user?.role === 'admin') {
      router.push('/admin');
    } else {
      router.push(next || '/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm animate-fade-up">
        <Link href="/" className="font-[family-name:var(--font-display)] font-semibold text-lg tracking-tight block mb-10">
          Resume<span className="text-accent">Genius</span>
        </Link>

        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold mb-1">Welcome back</h1>
        <p className="text-muted text-sm mb-8">Sign in to continue building</p>

        {error && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">EMAIL</label>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-graphite/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent text-sm bg-white transition"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="font-[family-name:var(--font-data)] text-[11px] tracking-wider text-muted block mb-1.5">PASSWORD</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-11 border border-graphite/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent text-sm bg-white transition"
                placeholder="••••••••"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-graphite transition">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full py-3.5 bg-graphite text-white rounded-xl font-medium hover:bg-accent transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? 'Signing in…' : 'Sign in'} {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <p className="text-center text-sm text-muted mt-8">
          New here? <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="text-accent font-medium hover:underline">Create a free account</Link>
        </p>
      </div>
    </div>
  );
}
