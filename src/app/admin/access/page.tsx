'use client';

import { useEffect, useState } from 'react';
import { Loader2, ChevronDown, Lock } from 'lucide-react';
import { UserPermissions } from '@/lib/access';
import ConfirmDialog from '@/components/ConfirmDialog';

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  accessLevel: 'full' | 'medium' | 'limited';
  permissions: UserPermissions;
}

const permissionLabels: { key: keyof UserPermissions; label: string }[] = [
  { key: 'templateExecutive', label: 'Executive template' },
  { key: 'templateModern', label: 'Modern template' },
  { key: 'buildWithProfile', label: 'Build with Profile' },
  { key: 'pdfExport', label: 'PDF export' },
  { key: 'aiAccess', label: 'AI Access (Spark)' },
  { key: 'atsFullInsights', label: 'ATS Score — full insights & auto-correct' },
];

export default function AdminAccessPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingFullAccess, setPendingFullAccess] = useState<AdminUserRow | null>(null);

  useEffect(() => {
    fetch('/api/admin/users')
      .then((res) => res.json())
      .then((data) => {
        if (data?.users) setUsers(data.users);
        setLoading(false);
      });
  }, []);

  const patchUser = async (id: string, body: Record<string, unknown>) => {
    setSavingId(id);
    setError(null);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Something went wrong');
    } else if (data.user) {
      setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, ...data.user } : u)));
    }
    setSavingId(null);
  };

  const handleAccessLevelChange = (u: AdminUserRow, accessLevel: 'full' | 'medium' | 'limited') => {
    if (u.accessLevel === 'full') return; // locked, backend would reject anyway

    if (accessLevel === 'full') {
      setPendingFullAccess(u);
      return;
    }

    patchUser(u._id, { accessLevel });
    if (accessLevel === 'medium') setExpandedId(u._id);
  };

  const confirmFullAccess = () => {
    if (!pendingFullAccess) return;
    patchUser(pendingFullAccess._id, { accessLevel: 'full' });
    setPendingFullAccess(null);
  };

  const handlePermissionToggle = (u: AdminUserRow, key: keyof UserPermissions) => {
    patchUser(u._id, { permissions: { ...u.permissions, [key]: !u.permissions[key] } });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 lg:py-16">
      <p className="font-[family-name:var(--font-data)] text-xs tracking-[0.2em] text-accent font-semibold mb-3">ADMIN PANEL</p>
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-graphite mb-4">Access Level</h1>
      <p className="text-sm text-muted mb-2 max-w-2xl">
        <span className="font-medium text-graphite">Full</span> unlocks everything and upgrades the account to Premium — this cannot be undone. <span className="font-medium text-graphite">Medium</span> lets you toggle individual features per user. <span className="font-medium text-graphite">Limited</span> applies the standard free/premium rules.
      </p>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm max-w-2xl">{error}</div>
      )}

      <div className="border border-line rounded-2xl overflow-x-auto mt-6">
        <table className="w-full text-sm min-w-[560px]">
          <thead className="bg-cloud text-muted text-left">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Access Level</th>
            </tr>
          </thead>
          <tbody>
            {users.filter((u) => u.role !== 'admin').map((u) => {
              const isLockedFull = u.accessLevel === 'full';
              return (
                <>
                  <tr key={u._id} className="border-t border-line">
                    <td className="px-5 py-3 text-graphite font-medium">{u.name}</td>
                    <td className="px-5 py-3 text-muted">{u.email}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {(['full', 'medium', 'limited'] as const).map((level) => {
                          const disabled = savingId === u._id || (isLockedFull && level !== 'full');
                          return (
                            <button
                              key={level}
                              onClick={() => handleAccessLevelChange(u, level)}
                              disabled={disabled}
                              className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize transition disabled:opacity-40 ${
                                u.accessLevel === level ? 'bg-graphite text-white' : 'border border-line text-muted hover:text-graphite'
                              } ${disabled && u.accessLevel !== level ? 'cursor-not-allowed' : ''}`}
                            >
                              {level}
                            </button>
                          );
                        })}
                        {isLockedFull && (
                          <span title="Full access is permanent and cannot be changed" className="ml-1 text-muted">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {u.accessLevel === 'medium' && (
                          <button onClick={() => setExpandedId(expandedId === u._id ? null : u._id)} className="ml-1 text-muted hover:text-graphite transition">
                            <ChevronDown className={`w-4 h-4 transition-transform ${expandedId === u._id ? 'rotate-180' : ''}`} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {u.accessLevel === 'medium' && expandedId === u._id && (
                    <tr className="border-t border-line bg-cloud/50">
                      <td colSpan={3} className="px-5 py-4">
                        <div className="grid sm:grid-cols-2 gap-3">
                          {permissionLabels.map((p) => (
                            <label key={p.key} className="flex items-center gap-2 text-sm text-graphite">
                              <input type="checkbox" checked={u.permissions[p.key]} onChange={() => handlePermissionToggle(u, p.key)} disabled={savingId === u._id} />
                              {p.label}
                            </label>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={!!pendingFullAccess}
        title="Grant full access?"
        message={
          pendingFullAccess
            ? `You are giving ${pendingFullAccess.name} full access to the site.\n\nThis unlocks every feature and upgrades them to Premium immediately. This action cannot be reversed — once granted, this account can no longer be set back to Medium or Limited access.`
            : ''
        }
        confirmLabel="Grant Full Access"
        cancelLabel="Cancel"
        danger
        onConfirm={confirmFullAccess}
        onCancel={() => setPendingFullAccess(null)}
      />
    </div>
  );
}