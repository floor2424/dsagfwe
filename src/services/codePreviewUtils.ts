export type PreviewKind = 'web' | 'react' | 'js' | 'python' | null;

export function getPreviewKind(language: string): PreviewKind {
  const lang = language.trim().toLowerCase();
  if (['html', 'htm', 'svg', 'css'].includes(lang)) return 'web';
  if (['jsx', 'tsx', 'react'].includes(lang)) return 'react';
  if (['js', 'javascript', 'mjs', 'ts', 'typescript'].includes(lang)) return 'js';
  if (['py', 'python', 'python3'].includes(lang)) return 'python';
  return null;
}
