import { AlertCircle, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';

const STATE_CONFIG = {
  synced: {
    label: 'Synced',
    Icon: CheckCircle2,
    classes: 'bg-[#E9F8EE] text-[#3B8B59] border-[#BBE5C9]',
  },
  pending_sync: {
    label: 'Pending sync',
    Icon: RefreshCw,
    classes: 'bg-[#FFF5E2] text-[#B4771B] border-[#F4D9A6]',
  },
  saved_locally: {
    label: 'Saved locally',
    Icon: CloudOff,
    classes: 'bg-[#F0ECFF] text-[#6A58A6] border-[#D5C9FA]',
  },
  failed: {
    label: 'Sync failed',
    Icon: AlertCircle,
    classes: 'bg-[#FFE7EE] text-[#BD4F73] border-[#F3B9CC]',
  },
};

export function SyncBadge({ state = 'synced', compact = false }) {
  const cfg = STATE_CONFIG[state] || STATE_CONFIG.synced;
  const { Icon } = cfg;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${cfg.classes} ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      }`}
    >
      <Icon size={compact ? 11 : 12} className={state === 'pending_sync' ? 'animate-spin' : ''} />
      {cfg.label}
    </span>
  );
}
