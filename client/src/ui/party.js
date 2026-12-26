/** Days worth a little paper rain: the first one, a week, a month, and then every fifty. */
export const isMilestone = (streak) => [1, 7, 30].includes(streak) || (streak > 0 && streak % 50 === 0);

export async function party() {
  try {
    const { default: confetti } = await import('canvas-confetti');
    const paper = { colors: ['#c8232b', '#1b2559', '#ffe59a', '#ffffff', '#1f6b4a'], shapes: ['square'], scalar: 1.1, ticks: 160, gravity: 1.1, disableForReducedMotion: true };
    confetti({ ...paper, particleCount: 45, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } });
    confetti({ ...paper, particleCount: 45, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } });
  } catch { /* only decoration */ }
}
