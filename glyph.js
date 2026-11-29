import { parse } from './vendor/opentype.module.min.js';

const FONTS = { garamond: ['EB Garamond (old-style serif)', './vendor/font_garamond.js'], inter: ['Inter (sans serif)', './vendor/font_inter.js'] };
const cache = {};
async function getFont(k) {
  if (cache[k]) return cache[k];
  const m = await import(FONTS[k][1]); const bin = atob(m.b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const font = parse(u8.buffer); font._kern = m.kern || {};
  // also register it for real CSS text in the leading demo
  try { const ff = new FontFace('lab-' + k, u8.buffer); await ff.load(); document.fonts.add(ff); } catch (e) { }
  return cache[k] = font;
}
const $ = (el, s) => el.querySelector(s);
const f1 = n => Math.round(n * 10) / 10;

export async function mount(el) {
  el.innerHTML = `<h3>Type anatomy lab (real font outlines)</h3>
  <div class="ctl">
    <label>Text <input id="gt" value="Hxgbdp" maxlength="14" style="font:inherit;padding:4px 8px;border-radius:6px;border:1px solid var(--line);background:transparent;color:inherit"></label>
    <label>Typeface <select id="gf">${Object.entries(FONTS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label>
    <label>Tracking <input type="range" id="gk" min="-100" max="400" step="10" value="0"><span class="out" id="gko"></span></label>
  </div>
  <div class="row mini">
    <label style="display:inline-flex;gap:5px;align-items:center;margin-right:12px"><input type="checkbox" id="gm" checked> Metric lines</label>
    <label style="display:inline-flex;gap:5px;align-items:center;margin-right:12px"><input type="checkbox" id="gb"> Bézier points</label>
    <label style="display:inline-flex;gap:5px;align-items:center;margin-right:12px"><input type="checkbox" id="gn" checked> Kerning</label>
    <button class="btn" data-t="Hxgbdp">Anatomy</button><button class="btn" data-t="AVATAR To">Kern pairs</button><button class="btn" data-t="aeobdq">Counters</button><button class="btn" data-t="RgQ">Serifs</button>
  </div>
  <div class="svgbox" style="color:var(--ink)"><svg id="gs" viewBox="0 0 720 300" style="width:100%;display:block" role="img" aria-label="Glyph outlines with metric lines"></svg></div>
  <p class="note" id="gnote"></p>
  <h3 style="margin-top:14px">Leading</h3>
  <div class="ctl"><label>Size / leading <input type="range" id="gl" min="9" max="24" step=".1" value="14.4"><span class="out" id="glo"></span></label>
  <div class="row mini"><button class="btn" data-l="11">12/11 too tight</button><button class="btn" data-l="14.4">12/14.4 auto</button><button class="btn" data-l="18">12/18 too loose</button></div></div>
  <div id="gp" style="border:1px solid var(--line);border-radius:10px;padding:12px 14px;max-width:520px"></div>
  <p class="note" style="font-size:.78em">Outlines read live from the font files with opentype.js (MIT). Fonts: EB Garamond and Inter, SIL Open Font License 1.1, via Fontsource.</p>`;
  const svg = $(el, '#gs');
  let font = await getFont('garamond');
  const draw = () => {
    if (!font) return;
    const text = $(el, '#gt').value || 'H', track = +$(el, '#gk').value, kern = $(el, '#gn').checked;
    const showM = $(el, '#gm').checked, showB = $(el, '#gb').checked;
    $(el, '#gko').textContent = (track > 0 ? '+' : '') + track + ' (1/1000 em)';
    const upm = font.unitsPerEm, glyphs = font.stringToGlyphs(text);
    const os2 = font.tables.os2 || {};
    const asc = font.charToGlyph('d').getBoundingBox().y2, desc = font.charToGlyph('p').getBoundingBox().y1;
    const xh = os2.sxHeight || font.charToGlyph('x').getBoundingBox().y2, cap = os2.sCapHeight || font.charToGlyph('H').getBoundingBox().y2;
    // layout in font units
    const xs = []; const kerns = []; let x = 0;
    glyphs.forEach((g, i) => {
      xs.push(x); x += g.advanceWidth + track * upm / 1000;
      if (i < glyphs.length - 1) { const k = kern ? (font._kern[text[i] + text[i + 1]] || 0) : 0; if (k) kerns.push([text[i] + text[i + 1], k]); x += k; }
    });
    const W = 720, H = 300, left = 96, avail = W - left - 20;
    const size = Math.min(avail / (x / upm), (H - 60) / ((asc - desc) / upm)), sc = size / upm;
    const base = 40 + asc * sc + ((H - 60) - (asc - desc) * sc) / 2;
    const x0 = left + (avail - x * sc) / 2;
    let out = '';
    if (showM) {
      const lines = [['Ascender line (top of d)', asc, '#7a5cc2'], ['Cap height', cap, '#2b7bb9'], ['x-height', xh, '#2f9e63'], ['Baseline', 0, '#d0504a'], ['Descender line (bottom of p)', desc, '#c27a1d']];
      let ly = -99, side = 0; lines.forEach(([n, v, c]) => { const y = base - v * sc; side = Math.abs(y - ly) < 16 ? 1 - side : 0; ly = y; out += `<line x1="8" x2="${W - 8}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="${n === 'Baseline' ? 1.6 : 1}" stroke-dasharray="${n === 'Baseline' ? '' : '5 4'}"/><text x="${side ? W - 8 : 8}" text-anchor="${side ? 'end' : 'start'}" y="${y - 4}" font-size="12" fill="${c}" font-weight="600" paint-order="stroke" stroke="var(--card,#fff)" stroke-width="3">${n} ${v}</text>`; });
    }
    glyphs.forEach((g, i) => {
      const p = g.getPath(x0 + xs[i] * sc, base, size);
      out += `<path d="${p.toPathData(2)}" fill="currentColor" fill-opacity="${showB ? .18 : .92}" fill-rule="nonzero" stroke="${showB ? 'currentColor' : 'none'}" stroke-width="1"/>`;
      if (showB) {
        let px = 0, py = 0, sx = 0, sy = 0, h = '', on = '', off = '';
        for (const c of p.commands) {
          if (c.type === 'M') { px = sx = c.x; py = sy = c.y; on += `<rect x="${c.x - 2.5}" y="${c.y - 2.5}" width="5" height="5"/>`; }
          else if (c.type === 'L') { px = c.x; py = c.y; on += `<rect x="${c.x - 2.5}" y="${c.y - 2.5}" width="5" height="5"/>`; }
          else if (c.type === 'Q') { h += `M${px} ${py}L${c.x1} ${c.y1}L${c.x} ${c.y}`; off += `<circle cx="${c.x1}" cy="${c.y1}" r="2.3"/>`; on += `<rect x="${c.x - 2.5}" y="${c.y - 2.5}" width="5" height="5"/>`; px = c.x; py = c.y; }
          else if (c.type === 'C') { h += `M${px} ${py}L${c.x1} ${c.y1}M${c.x2} ${c.y2}L${c.x} ${c.y}`; off += `<circle cx="${c.x1}" cy="${c.y1}" r="2.3"/><circle cx="${c.x2}" cy="${c.y2}" r="2.3"/>`; on += `<rect x="${c.x - 2.5}" y="${c.y - 2.5}" width="5" height="5"/>`; px = c.x; py = c.y; }
          else if (c.type === 'Z') { px = sx; py = sy; }
        }
        out += `<path d="${h}" stroke="#2b7bb9" stroke-width=".8" fill="none"/><g fill="#2b7bb9">${off}</g><g fill="#d0504a">${on}</g>`;
      }
    });
    svg.innerHTML = out;
    const quad = glyphs.some(g => (g.path.commands || []).some(c => c.type === 'Q'));
    let s = `Font units: ${upm} per em. x-height is ${Math.round(xh / upm * 100)}% of the em, cap height ${Math.round(cap / upm * 100)}%. `;
    s += font === cache.garamond ? 'Garamond is an old-style serif: small x-height, bracketed serifs, contrast between thick and thin strokes. ' : 'Inter is a sans serif: large x-height, no serifs, even stroke weight, built for screen legibility. ';
    if (showB) s += `Red squares are anchor (on-curve) points; blue circles are control (off-curve) points on handles. This font uses ${quad ? 'quadratic Béziers (one control point per curve, TrueType style)' : 'cubic Béziers (two handles per curve, like the Pen tool in Illustrator)'}. `;
    s += kerns.length ? 'Kerning in this text: ' + kerns.map(([p, k]) => `${p} ${k > 0 ? '+' : ''}${k}`).join(', ') + ' font units (from the font\'s kerning table). Turn kerning off to see the gaps open.' : kern ? 'No kern pairs in this text. Try "Kern pairs".' : 'Kerning is off.';
    if (track) s += ` Tracking adds ${track}/1000 em evenly between every letter, unlike kerning which changes one pair.`;
    $(el, '#gnote').textContent = s;
    const L = +$(el, '#gl').value; $(el, '#glo').textContent = `12/${f1(L)}${Math.abs(L - 14.4) < .05 ? ' (auto, 120%)' : L < 13 ? ' (too tight)' : L > 16.5 ? ' (too loose)' : ''}`;
    const fam = font === cache.garamond ? 'lab-garamond' : 'lab-inter';
    $(el, '#gp').innerHTML = `<p style="margin:0;font-family:${fam},serif;font-size:16px;line-height:${f1(L / 12 * 16)}px">Leading is the vertical distance from one baseline to the next. Written as size over leading, 12/14.4 means 12-point type on 14.4-point line spacing. Squeeze it and ascenders crash into descenders; open it too far and the eye loses its place between lines.</p>`;
  };
  el.querySelectorAll('input').forEach(i => i.oninput = draw);
  $(el, '#gf').oninput = async () => { font = await getFont($(el, '#gf').value); draw(); };
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { $(el, '#gt').value = b.dataset.t; if (b.dataset.t.startsWith('AVA')) $(el, '#gn').checked = true; if (b.dataset.t === 'RgQ' || b.dataset.t === 'aeobdq') $(el, '#gb').checked = false; draw(); });
  el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { $(el, '#gl').value = b.dataset.l; draw(); });
  draw();
}
