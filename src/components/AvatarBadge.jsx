const AVATAR_COLORS = [
  'bg-[#A3E635]',
  'bg-[#00E5FF]',
  'bg-[#FF90E8]',
  'bg-[#FFE600]'
];

function getInitial(name = '') {
  const clean = name.trim();
  return clean ? clean[0].toUpperCase() : 'S';
}

function getColorClass(name = '') {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

export default function AvatarBadge({
  name = '',
  avatarUrl = '',
  className = 'w-10 h-10 text-sm rounded-full',
  borderClass = 'border-2 border-black'
}) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || 'Student'}
        referrerPolicy="no-referrer"
        className={`flex-shrink-0 object-cover ${borderClass} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name || 'Student'}
      className={`flex-shrink-0 flex items-center justify-center font-mono font-extrabold text-black select-none ${getColorClass(name)} ${borderClass} ${className}`}
    >
      {getInitial(name)}
    </div>
  );
}
