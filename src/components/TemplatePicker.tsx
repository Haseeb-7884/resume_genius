'use client';

import { X, Check, Crown, Lock } from 'lucide-react';
import { TEMPLATES } from '@/lib/templates';
import { EffectiveAccess } from '@/lib/access';

interface Props {
  currentTemplateId: string;
  access: EffectiveAccess;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const templateAccessKey: Record<string, keyof EffectiveAccess | null> = {
  minimal: null, // always unlocked
  executive: 'templateExecutive',
  modern: 'templateModern',
};

export default function TemplatePicker({ currentTemplateId, access, onSelect, onClose }: Props) {
  const isTemplateLocked = (id: string) => {
    const key = templateAccessKey[id];
    return key ? !access[key] : false;
  };

  const handlePick = (templateId: string) => {
    if (isTemplateLocked(templateId)) return;
    onSelect(templateId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-graphite">Choose a template</h2>
          <button onClick={onClose} className="text-muted hover:text-graphite transition"><X className="w-5 h-5" /></button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {TEMPLATES.map((t) => {
            const isSelected = t.id === currentTemplateId;
            const isLocked = isTemplateLocked(t.id);
            return (
              <button
                key={t.id}
                onClick={() => handlePick(t.id)}
                className={`text-left rounded-xl border-2 p-4 transition relative ${
                  isSelected ? 'border-accent bg-accent/5' : isLocked ? 'border-line opacity-60 cursor-not-allowed' : 'border-line hover:border-graphite/30'
                }`}
              >
                {isLocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/40 rounded-xl">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-graphite bg-white px-3 py-1.5 rounded-full shadow-md">
                      <Lock className="w-3 h-3" /> Upgrade to unlock
                    </span>
                  </div>
                )}
                <div className="h-28 rounded-lg bg-cloud mb-3 flex items-center justify-center overflow-hidden">
                  {t.id === 'modern' ? (
                    <div className="flex w-full h-full">
                      <div className="w-1/3 bg-graphite" />
                      <div className="w-2/3 p-2 space-y-1">
                        <div className="h-1.5 bg-gray-300 rounded w-3/4" />
                        <div className="h-1.5 bg-gray-200 rounded w-full" />
                        <div className="h-1.5 bg-gray-200 rounded w-5/6" />
                      </div>
                    </div>
                  ) : t.id === 'executive' ? (
                    <div className="w-full h-full p-3 space-y-1.5">
                      <div className="h-2 bg-gray-400 rounded w-1/2 mx-auto" />
                      <div className="h-px bg-gray-300 my-2" />
                      <div className="h-1.5 bg-gray-200 rounded w-full" />
                      <div className="h-1.5 bg-gray-200 rounded w-5/6" />
                    </div>
                  ) : (
                    <div className="w-full h-full p-3 space-y-1.5">
                      <div className="h-2.5 bg-gray-400 rounded w-2/3" />
                      <div className="h-1.5 bg-gray-200 rounded w-full mt-2" />
                      <div className="h-1.5 bg-gray-200 rounded w-4/5" />
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold text-sm text-graphite">{t.name}</p>
                  {t.tier === 'premium' ? (
                    <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
                      <Crown className="w-2.5 h-2.5" /> PRO
                    </span>
                  ) : isSelected ? (
                    <Check className="w-4 h-4 text-accent" />
                  ) : null}
                </div>
                <p className="text-xs text-muted">{t.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}