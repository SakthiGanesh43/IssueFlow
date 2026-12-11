import { getInitials } from '../../utils/formatters';

const SIZE_MAP = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-14 w-14 text-lg',
};

export function Avatar({ user, size = 'sm', className = '' }) {
  if (!user) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full bg-slate-200 font-medium text-slate-500 shrink-0 ${SIZE_MAP[size]} ${className}`}
        title="Unassigned"
      >
        ?
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 shadow-xs ${SIZE_MAP[size]} ${className}`}
      style={{ backgroundColor: user.avatarColor || '#5146E5' }}
      title={`${user.name} (${user.role})`}
    >
      {getInitials(user.name)}
    </span>
  );
}
