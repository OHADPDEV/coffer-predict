let nP = 0;
function markP() {
  const i = 'p' + (++nP), lg = (id, a, b) => `<linearGradient id="${id}${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const defs = lg('a', '#FFFFFF', '#DCC6FA') + lg('b', '#C39AF0', '#7D45BE') + lg('c', '#E4D0FC', '#A673E0') + lg('d', '#8F58CF', '#4B2182') + lg('e', '#FFF6CF', '#E9BF62') + lg('f', '#D9A548', '#94641F');
  const P = (p, f) => `<polygon points="${p}" fill="url(#${f}${i})" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linejoin="round"/>`;
  const g = P('66,256 256,108 256,178 156,256', 'a') + P('256,108 446,256 356,256 256,178', 'b') + P('66,256 156,256 256,334 256,404', 'c') + P('256,334 356,256 446,256 256,404', 'd') +
    P('256,200 256,256 208,256', 'e') + P('256,200 304,256 256,256', 'f') + P('208,256 256,256 256,312', 'e') + P('256,256 304,256 256,312', 'f');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${defs}</defs><rect width="512" height="512" rx="116" fill="#000"/>${g}</svg>`;
}
