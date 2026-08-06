'use client';

import { useEffect, useState } from 'react';
import { Loader2, Users, Crown, Star, Ban, Trash2 } from 'lucide-react';

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  tier: 'free' | 'standard' | 'premium';
  role: 'user' | 'admin';
  suspended: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/users')
      .then((res) => res.json())
      .then((data) => {
        if (data?.users) setUsers(data.users);
        setLoading(false);
      });
  }, []);

  const handleSuspendToggle = async (u: AdminUserRow) => {
    setSavingId(u._id);
    const res = await fetch(`/api/admin/users/${u._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ suspended: !u.suspended }),
    });
    const data = await res.json();
    if (data.user) setUsers((prev) => prev.map((x) => (x._id === u._id ? { ...x, ...data.user } : x)));
    setSavingId(null);
  };

  const handleDelete = async (u: AdminUserRow) => {
    if (!confirm(`Permanently delete ${u.name} (${u.email})? This also deletes their resumes and profile. This cannot be undone.`)) return;
    setSavingId(u._id);
    const res = await fetch(`/api/admin/users/${u._id}`, { method: 'DELETE' });
    if (res.ok) setUsers((prev) => prev.filter((x) => x._id !== u._id));
    setSavingId(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  const totalUsers = users.length;
  const premiumCount = users.filter((u) => u.tier === 'premium').length;
  const standardCount = users.filter((u) => u.tier === 'standard').length;
  const freeCount = users.filter((u) => u.tier === 'free').length;
  const suspendedCount = users.filter((u) => u.suspended).length;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-8">Total Users</h1>

      <div className="grid sm:grid-cols-5 gap-4 mb-10">
        <div className="border border-line rounded-2xl p-5">
          <Users className="w-4 h-4 text-accent mb-2" />
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">{totalUsers}</p>
          <p className="text-xs text-muted mt-1">Total users</p>
        </div>
        <div className="border border-line rounded-2xl p-5">
          <Crown className="w-4 h-4 text-accent mb-2" />
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">{premiumCount}</p>
          <p className="text-xs text-muted mt-1">Premium tier</p>
        </div>
        <div className="border border-line rounded-2xl p-5">
          <Star className="w-4 h-4 text-accent mb-2" />
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">{standardCount}</p>
          <p className="text-xs text-muted mt-1">Standard tier</p>
        </div>
        <div className="border border-line rounded-2xl p-5">
          <Users className="w-4 h-4 text-muted mb-2" />
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">{freeCount}</p>
          <p className="text-xs text-muted mt-1">Free tier</p>
        </div>
        <div className="border border-line rounded-2xl p-5">
          <Ban className="w-4 h-4 text-red-500 mb-2" />
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-graphite">{suspendedCount}</p>
          <p className="text-xs text-muted mt-1">Suspended</p>
        </div>
      </div>

      <div className="border border-line rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead className="bg-cloud text-muted text-left">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Tier</th>
              <th className="px-5 py-3 font-medium">Joined</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-t border-line">
                <td className="px-5 py-3 text-graphite font-medium">{u.name}</td>
                <td className="px-5 py-3 text-muted">{u.email}</td>
                <td className="px-5 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-graphite/5 text-muted capitalize">{u.tier}</span></td>
                <td className="px-5 py-3 text-muted text-xs">{new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.suspended ? 'bg-red-50 text-red-600' : 'bg-accent/10 text-accent'}`}>
                    {u.suspended ? 'Suspended' : 'Active'}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {u.role === 'admin' ? (
                    <span className="text-xs text-muted">—</span>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button onClick={() => handleSuspendToggle(u)} disabled={savingId === u._id} className="text-xs font-medium text-muted hover:text-graphite transition disabled:opacity-50">
                        {u.suspended ? 'Unsuspend' : 'Suspend'}
                      </button>
                      <button onClick={() => handleDelete(u)} disabled={savingId === u._id} className="flex items-center gap-1 text-xs font-medium text-muted hover:text-red-500 transition disabled:opacity-50">
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}