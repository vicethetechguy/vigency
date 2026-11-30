/**
 * Emoji avatars used wherever a person appears (reviews, creator pills, the
 * cohort row). The same name or id always gets the same emoji and colour.
 */

export const AVATAR_EMOJIS = ['🦊', '🐼', '🦁', '🐯', '🐨', '🐸', '🦄', '🐙', '🐵', '🐧', '🦉', '🐳', '🐝', '🦋', '🐢', '🐬', '🦩', '🐻', '🐰', '🐲'];
export const AVATAR_COLORS = ['#e91eae', '#f9c80e', '#b05cff', '#ff6a2a', '#2a2a2e'];

function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function avatarFor(seed: string): { emoji: string; color: string } {
  const h = hash(seed || 'vigency');
  return { emoji: AVATAR_EMOJIS[h % AVATAR_EMOJIS.length], color: AVATAR_COLORS[(h >>> 8) % AVATAR_COLORS.length] };
}
