// Generate lobster avatar color/style based on conversation style
export function getLobsterAvatarGradient(style?: string): string {
  const colors: Record<string, string> = {
    friendly: 'from-[#ff6b6b] to-[#ff8e53]',
    direct: 'from-[#4ECDC4] to-[#3dbdb5]',
    playful: 'from-[#FFD93D] to-[#ff8e53]',
    serious: 'from-[#6c5ce7] to-[#a29bfe]',
  };
  return colors[style || 'friendly'] || colors.friendly;
}
