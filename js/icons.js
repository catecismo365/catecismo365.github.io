/**
 * Biblioteca de Ícones Vetoriais Sacro-Editoriais — Catecismo 365
 *
 * Substitui integralmente emojis do sistema operacional por traços vetoriais SVG
 * consistentes (stroke-width 1.85), herdando a paleta ouro/carmim via currentColor.
 */

export const SVG_ICONS = Object.freeze({
  flame:
    '<path fill="currentColor" stroke="none" d="M12.7 2.2c.4 2.5-.8 4.4-2.1 5.9-1.2 1.4-2.2 2.7-2.2 4.5 0 1.4.8 2.6 2 3.1-.5-1.1-.3-2.5.7-3.4.5 1.2 1.4 2 2.4 2.8.8.7 1.4 1.6 1.4 2.8 0 1.5-1 2.7-2.5 3.1 3.7-.3 6.5-3.4 6.5-7.3 0-4.7-3.1-8.8-6.2-11.5zM9.2 21c-2.6-1-4.2-3.5-4.2-6.5 0-2.6 1.1-4.8 2.8-6.7-.1 1.3.3 2.5 1.1 3.4-.9 1.1-1.3 2.4-1.3 3.8 0 2.6 1.5 4.8 3.6 5.9-.7.2-1.4.2-2 .1z"/>',
  sprout:
    '<path d="M12 21v-9"/><path d="M12 12C12 7.5 15.5 4.5 20 4c-.3 4.5-3.3 8-8 8z"/><path d="M12 14C12 10 9 7.2 4.5 7c.2 4 3 7 7.5 7z"/>',
  candle:
    '<path d="M12 3c1.2 1.6 1.8 2.7 1.8 3.8a1.8 1.8 0 1 1-3.6 0C10.2 5.7 10.8 4.6 12 3z"/><rect x="8.5" y="10.5" width="7" height="10.5" rx="1.5"/><path d="M6.5 21h11"/>',
  book:
    '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  dove:
    '<path d="M3 14c2.5-1 4.5-3.5 5.5-6.5 1.6 2 4.1 3 6.8 2.7 1.2-2 3-3.4 5.2-4.2-.8 2.5-1.1 4.8-1 7.2-1.4 3.4-4.7 5.8-8.7 5.8-3.2 0-5.8-1.8-7.8-5z"/><path d="M15.5 13.5 21 15"/>',
  shield:
    '<path d="M12 2.5 4.5 5.5v6c0 5 3.3 8.8 7.5 10 4.2-1.2 7.5-5 7.5-10v-6L12 2.5z"/><path d="M12 7v8"/><path d="M9 10.5h6"/>',
  chalice:
    '<path d="M7 3h10v4a5 5 0 0 1-10 0V3z"/><path d="M12 12v6"/><path d="M8 21h8"/><path d="M9.5 18h5"/>',
  cross:
    '<path d="M12 3v18"/><path d="M6.5 9h11"/><circle cx="12" cy="9" r="2.2"/>',
  crown:
    '<path d="M3 17 5 7l4.5 4L12 5l2.5 6L19 7l2 10H3z"/><path d="M4 20h16"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H4.5a1.5 1.5 0 0 0 0 3H8"/><path d="M16 6h3.5a1.5 1.5 0 0 1 0 3H16"/><path d="M12 13v5"/><path d="M8 21h8"/><path d="M9.5 18h5"/>',
  laurel:
    '<path d="M7 20c-2.5-2.8-3.5-6.3-2.5-10.5C5.2 6.5 7 4.2 9 3"/><path d="M17 20c2.5-2.8 3.5-6.3 2.5-10.5C18.8 6.5 17 4.2 15 3"/><path d="M5 12l2.8-1.2"/><path d="M6 16l2.8-1"/><path d="M19 12l-2.8-1.2"/><path d="M18 16l-2.8-1"/><circle cx="12" cy="11" r="2.5"/>',
  scroll:
    '<path d="M7 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 1-2 2H6a2 2 0 0 1 0-4h1V6a2 2 0 0 1 0-2z"/><path d="M10 9h4"/><path d="M10 13h4"/>',
  scales:
    '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M7 7 4.5 13h5L7 7z"/><path d="M17 7l-2.5 6h5L17 7z"/><path d="M8 21h8"/>',
  hands:
    '<path d="M12 4v14"/><path d="M8.5 17.5 12 4l3.5 13.5"/><path d="M6 20h12"/><path d="M9 12.5h6"/>',
  quill:
    '<path d="M20 4c-5.5 0-10.5 3.8-12.5 9.5L5 20l6.5-2.5C17.2 15.5 20 10.5 20 4z"/><path d="M5 20l8-8"/>',
  lock:
    '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check:
    '<polyline points="20 6 9 17 4 12"/>',
  volume:
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/>',
  play:
    '<polygon fill="currentColor" stroke="none" points="6 4 20 12 6 20 6 4"/>',
  pause:
    '<rect fill="currentColor" stroke="none" x="6" y="4" width="4.2" height="16" rx="1"/><rect fill="currentColor" stroke="none" x="13.8" y="4" width="4.2" height="16" rx="1"/>',
  stop:
    '<rect fill="currentColor" stroke="none" x="5.5" y="5.5" width="13" height="13" rx="2"/>',
  skipPrev:
    '<polygon fill="currentColor" stroke="none" points="19 20 9 12 19 4 19 20"/><rect fill="currentColor" stroke="none" x="5" y="4.5" width="2.5" height="15" rx="1"/>',
  skipNext:
    '<polygon fill="currentColor" stroke="none" points="5 4 15 12 5 20 5 4"/><rect fill="currentColor" stroke="none" x="16.5" y="4.5" width="2.5" height="15" rx="1"/>',
  starOutline:
    '<polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/>',
  starSolid:
    '<polygon fill="currentColor" stroke="currentColor" points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/>',
  close:
    '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  medal:
    '<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 9.8 6 3h4l2 4.5L14 3h4l-2.5 6.8"/>',
  sparkle:
    '<path d="M12 3l2.1 6.1L20 11.2l-5.9 2.1L12 19.5l-2.1-6.2L4 11.2l5.9-2.1L12 3z"/>',
});

export function renderIcon(name, className = 'ui-icon') {
  const inner = SVG_ICONS[name] || SVG_ICONS.medal;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
