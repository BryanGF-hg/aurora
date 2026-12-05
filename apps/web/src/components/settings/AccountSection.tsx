// ═══════════════════════════════════════════════════════════════
// Aurora — Account Section (Settings)
// Optional local profile: name, email, avatar
// ═══════════════════════════════════════════════════════════════

import { useState, useRef } from 'react';
import { User, Mail, Camera, Trash2 } from 'lucide-react';
import { useSettingsStore } from '@/stores/settings-store';
import type { UserAccount } from '@/types';
import clsx from 'clsx';

function AvatarPicker({
  current,
  onChange,
}: {
  current: string;
  onChange: (dataUri: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Image must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChange(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <button
      onClick={() => inputRef.current?.click()}
      className="relative group w-16 h-16 rounded-full overflow-hidden border-2 border-aurora-border hover:border-aurora-primary transition-colors"
    >
      {current ? (
        <img src={current} alt="Avatar" className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full bg-aurora-surface flex items-center justify-center">
          <User size={24} className="text-aurora-text-muted" />
        </div>
      )}
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
        <Camera size={16} className="text-white" />
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
    </button>
  );
}

export function AccountSection() {
  const { settings, setSetting } = useSettingsStore();
  const account = settings.account;

  const [name, setName] = useState(account?.name ?? '');
  const [email, setEmail] = useState(account?.email ?? '');
  const [avatar, setAvatar] = useState(account?.avatarUrl ?? '');

  const save = () => {
    if (!name.trim()) return;
    const updated: UserAccount = {
      name: name.trim(),
      email: email.trim(),
      avatarUrl: avatar,
      createdAt: account?.createdAt ?? Date.now(),
    };
    setSetting('account', updated);
  };

  const remove = () => {
    if (!confirm('Remove your local profile? Data stays, only name/avatar are cleared.')) return;
    setSetting('account', null);
    setName('');
    setEmail('');
    setAvatar('');
  };

  const hasChanges =
    name.trim() !== (account?.name ?? '') ||
    email.trim() !== (account?.email ?? '') ||
    avatar !== (account?.avatarUrl ?? '');

  return (
    <div className="space-y-6">
      {/* Profile card */}
      <div className="flex items-start gap-4">
        <AvatarPicker current={avatar} onChange={setAvatar} />
        <div className="flex-1 space-y-3">
          {/* Name */}
          <div>
            <label className="text-2xs text-aurora-text-muted uppercase tracking-wider mb-1 block">
              Name
            </label>
            <div className="flex items-center gap-2">
              <User size={14} className="text-aurora-text-muted shrink-0" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="flex-1 px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary"
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="text-2xs text-aurora-text-muted uppercase tracking-wider mb-1 block">
              Email (optional)
            </label>
            <div className="flex items-center gap-2">
              <Mail size={14} className="text-aurora-text-muted shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 px-2 py-1.5 text-sm rounded-md bg-aurora-surface border border-aurora-border text-aurora-text placeholder:text-aurora-text-muted outline-none focus:border-aurora-primary"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={save}
          disabled={!name.trim() || !hasChanges}
          className={clsx(
            'px-4 py-1.5 rounded-md text-sm font-medium transition-colors',
            'bg-aurora-primary text-aurora-bg hover:opacity-90',
            (!name.trim() || !hasChanges) && 'opacity-50 cursor-not-allowed',
          )}
        >
          {account ? 'Update profile' : 'Create profile'}
        </button>

        {account && (
          <button
            onClick={remove}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-aurora-danger hover:bg-aurora-danger/10 transition-colors"
          >
            <Trash2 size={13} />
            Remove
          </button>
        )}
      </div>

      {/* Info */}
      <div className="py-3 px-2 rounded-lg bg-aurora-surface/50">
        <p className="text-2xs text-aurora-text-muted italic">
          Your profile is stored locally. It appears in the sidebar menu and is used
          for exports and sharing. No account or login is required — Aurora is local-first.
        </p>
      </div>
    </div>
  );
}
