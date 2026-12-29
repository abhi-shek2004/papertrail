/**
 * How far the visitor has scrolled through the pinned stages section, counted in
 * stages: 0 at the first, 4 at the last. It runs a little past 4 so the last
 * stage stays on screen before the page moves on.
 */
export function stageProgress(section: HTMLElement): number {
  const { top, height } = section.getBoundingClientRect();
  const scrolled = -top / (height - innerHeight);
  return Math.min(Math.max(scrolled, 0), 1) * 4.5;
}
