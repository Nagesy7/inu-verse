// Title wording stays in one world. A preview host may say preview.
// The production site and production deployment hosts say live only.
const LIVE = 'Pick anything: your look updates as you choose';
const PREVIEW = 'Pick anything: the preview updates as you choose';

export function previewHost(host = '') {
  const h = String(host || '').toLowerCase().split(':')[0];
  if (!h || h === 'localhost' || h === '127.0.0.1' || h.endsWith('.local')) return true;
  return h.includes('-git-');
}

export function titleCaption(host) {
  return previewHost(host) ? PREVIEW : LIVE;
}

export function mixesPreviewAndLive(text) {
  const t = String(text || '').toLowerCase();
  return t.includes('preview') && t.includes('live');
}
