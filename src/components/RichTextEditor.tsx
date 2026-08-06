'use client';

import { useRef, useEffect, useCallback } from 'react';
import { Bold, Italic, Underline, List, ListOrdered } from 'lucide-react';

interface Props {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  placeholder?: string;
}

// Deliberately dependency-free — contentEditable + document.execCommand
// rather than pulling in TipTap/Quill/etc. execCommand is old but still
// universally supported for this small a feature set (bold/italic/
// underline/lists), and avoids adding a new package dependency.
export default function RichTextEditor({ value, onChange, onBlur, placeholder }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const isFocused = useRef(false);

  // Only sync external value into the DOM when the field isn't actively
  // being typed in — otherwise the cursor jumps to the start on every
  // keystroke, since React would be fighting the browser's own edit state.
  useEffect(() => {
    if (ref.current && !isFocused.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || '';
    }
  }, [value]);

  const exec = useCallback((command: string) => {
    document.execCommand(command, false);
    ref.current?.focus();
    if (ref.current) onChange(ref.current.innerHTML);
  }, [onChange]);

  const isEmpty = !value || value === '<br>' || value === '<div><br></div>';

  return (
    <div className="border border-line rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-accent/30 focus-within:border-accent transition">
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-line bg-cloud">
        <ToolbarButton onClick={() => exec('bold')} label="Bold"><Bold className="w-3.5 h-3.5" /></ToolbarButton>
        <ToolbarButton onClick={() => exec('italic')} label="Italic"><Italic className="w-3.5 h-3.5" /></ToolbarButton>
        <ToolbarButton onClick={() => exec('underline')} label="Underline"><Underline className="w-3.5 h-3.5" /></ToolbarButton>
        <div className="w-px h-4 bg-line mx-1" />
        <ToolbarButton onClick={() => exec('insertUnorderedList')} label="Bullet list"><List className="w-3.5 h-3.5" /></ToolbarButton>
        <ToolbarButton onClick={() => exec('insertOrderedList')} label="Numbered list"><ListOrdered className="w-3.5 h-3.5" /></ToolbarButton>
      </div>
      <div className="relative">
        {isEmpty && placeholder && (
          <span className="absolute left-3.5 top-2.5 text-sm text-muted pointer-events-none">{placeholder}</span>
        )}
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          onFocus={() => { isFocused.current = true; }}
          onBlur={() => { isFocused.current = false; onBlur?.(); }}
          onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
          className="w-full px-3.5 py-2.5 text-sm text-graphite min-h-[90px] focus:outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
        />
      </div>
    </div>
  );
}

function ToolbarButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()} // preserve text selection when clicking toolbar
      onClick={onClick}
      title={label}
      className="p-1.5 rounded-md text-graphite/70 hover:bg-white hover:text-graphite transition"
    >
      {children}
    </button>
  );
}