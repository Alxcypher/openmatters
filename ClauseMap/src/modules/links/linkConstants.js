export const LINK_TYPES = {
  depends_on: { label: 'Depends On', color: '#4A9EFF' },
  conflicts_with: { label: 'Conflicts With', color: '#F87171' },
  supplements: { label: 'Supplements', color: '#34D399' },
  references: { label: 'References', color: '#A78BFA' },
  supersedes: { label: 'Supersedes', color: '#FB923C' },
};

export const LINK_TYPE_OPTIONS = Object.entries(LINK_TYPES).map(([value, { label }]) => ({
  value,
  label,
}));

export const IMPORTANCE_LEVELS = {
  low: { label: 'Low', color: '#34D399' },
  medium: { label: 'Medium', color: '#FBBF24' },
  high: { label: 'High', color: '#F87171' },
};

export const IMPORTANCE_OPTIONS = Object.entries(IMPORTANCE_LEVELS).map(([value, { label }]) => ({
  value,
  label,
}));
