// <release-tower>: assign `.data` (see src/convert.mjs for the shape). Colours and fonts come from the
// host page through the --rt-* custom properties. Content put inside the tag shows until this loads.
const CSS = `
  :host { display: block; color: var(--rt-text, #e9eef8); font: 14px/1.4 var(--rt-font, system-ui, sans-serif); --t: 0.42s cubic-bezier(0.2, 0.8, 0.2, 1); --mono: var(--rt-mono, ui-monospace, Menlo, Consolas, monospace); }
  * { box-sizing: border-box; }
  .top { position: sticky; top: var(--rt-top, 0px); z-index: 5; background: linear-gradient(var(--rt-bg, #0d1017) 88%, transparent); padding: 14px 0 18px; }
  .title { display: flex; align-items: flex-end; gap: 14px; overflow: hidden; }
  .big { font: 700 58px/0.95 var(--rt-title, var(--mono)); letter-spacing: -0.04em; display: inline-block; transform-origin: 0 100%; }
  .big.long { font-size: 38px; letter-spacing: -0.02em; }
  .big.pop { animation: pop 0.5s cubic-bezier(0.2, 0.9, 0.25, 1.15); }
  @keyframes pop { from { transform: translateY(85%) scale(0.35); opacity: 0; } to { transform: none; opacity: 1; } }
  .meta { padding-bottom: 6px; color: var(--rt-muted, #9aa7c0); font-size: 12.5px; line-height: 1.35; }
  .meta b { display: block; color: var(--rt-text, #e9eef8); font: 600 12px var(--mono); }
  .rail { display: flex; align-items: center; gap: 6px; margin-top: 12px; }
  .step { appearance: none; border: 1px solid var(--rt-line, #232b3d); background: var(--rt-panel, #141926); color: inherit; width: 28px; height: 28px; border-radius: 50%; font: 15px/1 system-ui; cursor: pointer; flex: 0 0 auto; }
  .step:disabled { opacity: 0.3; cursor: default; }
  .stops { position: relative; display: flex; flex: 1 1 auto; min-width: 0; }
  .stops::before { content: ''; position: absolute; left: 8%; right: 8%; top: 6px; height: 2px; background: var(--rt-line, #232b3d); }
  .stop { appearance: none; background: none; border: 0; color: var(--rt-dim, #6f7d99); font: 600 10.5px/1 var(--mono); flex: 1 1 0; min-width: 0; padding: 0; cursor: pointer; position: relative; display: grid; justify-items: center; gap: 5px; overflow: hidden; }
  .stop i { width: 8px; height: 8px; border-radius: 50%; background: var(--rt-bg, #0d1017); border: 2px solid var(--rt-dim, #6f7d99); margin-top: 3px; transition: all 0.25s; }
  .stop.past i { border-color: var(--rt-muted, #9aa7c0); background: var(--rt-muted, #9aa7c0); }
  .stop[aria-checked="true"] { color: var(--rt-text, #e9eef8); }
  .stop[aria-checked="true"] i { width: 14px; height: 14px; margin-top: 0; margin-bottom: -1px; background: var(--rt-text, #e9eef8); border-color: var(--rt-text, #e9eef8); }
  :focus-visible { outline: 2px solid var(--rt-text, #e9eef8); outline-offset: 3px; }
  .cats { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 20px; }
  .cat { appearance: none; border: 1px solid var(--rt-line, #232b3d); background: var(--rt-panel, #141926); color: inherit; font: inherit; font-size: 12px; padding: 4px 10px 4px 8px; border-radius: 999px; cursor: pointer; display: flex; align-items: center; gap: 6px; }
  .cat i { width: 10px; height: 10px; border-radius: min(3px, var(--rt-r, 3px)); background: var(--c); }
  .cat[aria-pressed="true"] { border-color: var(--c); box-shadow: inset 0 0 0 1px var(--c); }

  .tower { display: flex; flex-direction: column-reverse; align-items: center; }
  .floor { width: 100%; border-radius: var(--rt-R, 14px); padding: 2px 10px 6px; border: 1px solid transparent; cursor: pointer; scroll-margin-top: 170px; transition: width var(--t), padding var(--t), margin var(--t), background var(--t), border-color var(--t), opacity var(--t), transform var(--t); }
  .fh { display: flex; align-items: center; gap: 10px; font: 600 11px/1 var(--mono); color: var(--rt-dim, #6f7d99); padding: 7px 0 6px; transition: font-size var(--t), color var(--t), padding var(--t); }
  .fh::before, .fh::after { content: ''; flex: 1 1 0; height: 1px; background: var(--rt-line, #232b3d); }
  .bricks { display: flex; flex-direction: column; gap: 3px; }
  .brick { border-radius: var(--rt-r, 5px); background-color: var(--c); border: 1.5px solid var(--c); color: var(--rt-brick-ink, #10131a); font-weight: 600; font-size: 11.5px; height: 22px; line-height: 19px; padding: 0 9px; display: flex; justify-content: space-between; gap: 10px; white-space: nowrap; overflow: hidden; transition: height var(--t), line-height var(--t), font-size var(--t), opacity var(--t), background-color 0.3s; }
  .brick span { overflow: hidden; text-overflow: ellipsis; }
  .floor.lit .brick span { white-space: normal; }
  .brick em { font: 700 9.5px/inherit var(--mono); font-style: normal; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.7; flex: 0 0 auto; }
  .brick.improve { background-image: repeating-linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0 6px, transparent 6px 12px); }
  :host([bricks="outline"]) .brick { background-color: color-mix(in srgb, var(--c) 12%, transparent); color: var(--c); }
  :host([bricks="outline"]) .brick.improve { background-image: repeating-linear-gradient(135deg, color-mix(in srgb, var(--c) 22%, transparent) 0 6px, transparent 6px 12px); }

  .floor.lit { background: var(--rt-panel, #19213a); border-color: var(--rt-edge, #35436a); padding: 6px 12px 14px; margin: 8px 0; box-shadow: 0 10px 40px -22px #000; cursor: default; }
  .floor.lit .fh { font-size: 17px; color: var(--rt-text, #e9eef8); padding: 10px 0 12px; }
  .floor.lit .fh::before, .floor.lit .fh::after { background: var(--rt-edge, #35436a); }
  .floor.lit .brick { height: auto; min-height: 38px; line-height: 1.3; padding-block: 8px; align-items: center; font-size: 14px; }
  .floor.future { width: 62%; padding: 0 8px 2px; opacity: 0.6; transform: translateY(-10px); }
  .floor.future .fh { font-size: 9px; padding: 3px 0; }
  .floor.future .bricks { gap: 2px; }
  .floor.future .brick { height: 5px; line-height: 5px; font-size: 0; border-width: 0; }
  .floor.future .brick em { display: none; }
  :host([bricks="outline"]) .floor.future .brick { background-color: var(--c); }
  .tower.filtered .brick:not(.match) { background-color: var(--rt-line, #232b3d); border-color: var(--rt-line, #232b3d); background-image: none; color: var(--rt-dim, #6f7d99); }

  .ground { height: 3px; border-radius: 2px; background: var(--rt-muted, #9aa7c0); margin: 12px 0 14px; }
  .label { font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--rt-muted, #9aa7c0); font-weight: 600; display: flex; justify-content: space-between; margin: 0 10px 8px; }
  .label[hidden] { display: none; }
  .label b { color: var(--rt-text, #e9eef8); font-family: var(--mono); letter-spacing: 0; }
  .bugs { display: flex; flex-direction: column; gap: 4px; margin: 0 10px; }
  .bug { border-radius: var(--rt-r, 5px); font-size: 12.5px; padding: 5px 9px; display: flex; justify-content: space-between; gap: 10px; transition: opacity 0.3s, background 0.3s; }
  .bug em { font: 600 10px/1.8 var(--mono); font-style: normal; white-space: nowrap; opacity: 0.85; }
  .bug.open { background: var(--rt-bug, #ff5247); color: var(--rt-bug-ink, #1a0907); font-weight: 700; border: 1.5px solid var(--rt-bug, #ff5247); }
  .bug.done { border: 1.5px dashed var(--rt-bug, #ff5247); color: var(--rt-bug, #ff5247); }
  .more { font-size: 12.5px; color: var(--rt-muted, #9aa7c0); padding: 4px 9px 0; }
  .more:empty, .floor:not(.lit) .more { display: none; }
  .bug.absent { display: none; }
  @media (max-width: 480px) { .big { font-size: 46px; } .big.long { font-size: 32px; } .brick em { display: none; } .floor.lit .brick em { display: block; } }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`
const TYPE = { add: 'New', improve: 'Better', change: 'Changed' }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// Importable on a server, where there is no HTMLElement and nothing is defined
export class ReleaseTower extends (globalThis.HTMLElement ?? class {}) {
  constructor() { super(); this.attachShadow({ mode: 'open' }) }
  // data: { releases: [newest first: { version, date, built, fixed, changes: [{ type, scope, title }], fixes: [{ scope, title, since? }] }] }
  // `built` and `fixed` are the real totals; `changes` and `fixes` may be a selection of them.
  set data(d) {
    const V = [...d.releases].reverse() // oldest first
    const at = (ver) => V.findIndex((r) => r.version === ver)
    this.V = V
    this.F = V.flatMap((r, vi) => r.changes.map((c) => ({ ...c, vi })))
    // Only a fix that names the release its problem started in is ever shown as an open problem
    this.B = V.flatMap((r, vi) => (r.fixes || []).map((f) => ({ ...f, fixed: vi, since: f.since && at(f.since) >= 0 ? at(f.since) : vi })))
      .sort((a, b) => b.fixed - a.fixed || b.since - a.since)
    this.cats = [...new Set(this.F.map((f) => f.scope))]
    this.k = -1; this.cat = null
    this.build(); this.set(V.length - 1, true)
  }
  col(scope) { return `var(--rt-cat-${(this.cats.indexOf(scope) % 8) + 1})` }
  build() {
    const { V, F, B } = this, N = V.length
    this.shadowRoot.innerHTML = `<style>${CSS}</style>
      <div class="top">
        <div class="title"><span class="big"></span><div class="meta"></div></div>
        <div class="rail">
          <button class="step newer" aria-label="Newer release">&lsaquo;</button>
          <div class="stops" role="radiogroup" aria-label="Release">${V.map((r, i) => `<button class="stop" role="radio" data-k="${i}"><i></i>${esc(r.version)}</button>`).reverse().join('')}</div>
          <button class="step older" aria-label="Older release">&rsaquo;</button>
        </div>
      </div>
      <div class="cats">${this.cats.map((c) => `<button class="cat" data-cat="${esc(c)}" aria-pressed="false" style="--c:${this.col(c)}"><i></i>${esc(cap(c))}</button>`).join('')}</div>
      <div class="tower">${V.map((r, vi) => `<div class="floor" data-vi="${vi}" tabindex="0" role="button" aria-label="Release ${esc(r.version)}">
        <div class="fh"><span>${esc(r.version)}</span></div>
        <div class="bricks">${F.filter((f) => f.vi === vi).map((f) => `<div class="brick ${f.type}" data-cat="${esc(f.scope)}" style="--c:${this.col(f.scope)}"><span>${esc(f.title)}</span><em>${TYPE[f.type] || ''}</em></div>`).join('')}${r.built > r.changes.length ? `<div class="more">and ${r.built - r.changes.length} more</div>` : ''}</div>
      </div>`).join('')}</div>
      <div class="ground"></div>
      <div class="label"><span></span> <b class="pc"></b></div>
      <div class="bugs">${B.map((b, i) => `<div class="bug" data-i="${i}"><span>${esc(b.title)}</span><em></em></div>`).join('')}<div class="more"></div></div>`
    const root = this.shadowRoot
    root.querySelectorAll('.stop').forEach((s) => s.addEventListener('click', () => this.set(+s.dataset.k)))
    root.querySelectorAll('.floor').forEach((f) => {
      f.addEventListener('click', () => this.set(+f.dataset.vi))
      f.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.set(+f.dataset.vi) } })
    })
    root.querySelectorAll('.cat').forEach((c) => c.addEventListener('click', () => { this.cat = this.cat === c.dataset.cat ? null : c.dataset.cat; this.paint() }))
    root.querySelector('.newer').addEventListener('click', () => this.set(this.k + 1))
    root.querySelector('.older').addEventListener('click', () => this.set(this.k - 1))
    root.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); this.set(this.k + 1) }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); this.set(this.k - 1) }
    })
  }
  set(i, quiet) {
    i = Math.max(0, Math.min(this.V.length - 1, i))
    if (i === this.k) return
    this.k = i
    const big = this.shadowRoot.querySelector('.big')
    big.textContent = this.V[i].version; big.classList.toggle('long', this.V[i].version.length > 5)
    if (!quiet) { big.classList.remove('pop'); void big.offsetWidth; big.classList.add('pop') }
    this.paint()
    if (!quiet) this.shadowRoot.querySelector('.floor.lit').scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  paint() {
    const { V, F, B, k, cat } = this, N = V.length, root = this.shadowRoot
    root.querySelectorAll('.stop').forEach((s) => { const i = +s.dataset.k; s.setAttribute('aria-checked', i === k); s.tabIndex = i === k ? 0 : -1; s.classList.toggle('past', i < k) })
    root.querySelector('.newer').disabled = k === N - 1; root.querySelector('.older').disabled = k === 0
    root.querySelector('.meta').innerHTML = `<b>${esc(V[k].date)}${k === N - 1 ? ' &middot; current' : ''}</b>${many(V[k].built ?? V[k].changes.length, 'change')}, ${many(V[k].fixed ?? (V[k].fixes || []).length, 'fix', 'fixes')}`
    root.querySelectorAll('.cat').forEach((c) => c.setAttribute('aria-pressed', c.dataset.cat === cat))
    root.querySelector('.tower').classList.toggle('filtered', !!cat)
    root.querySelectorAll('.floor').forEach((fl) => {
      const vi = +fl.dataset.vi
      fl.classList.toggle('lit', vi === k); fl.classList.toggle('future', vi > k)
      fl.querySelectorAll('.brick').forEach((b) => { b.style.opacity = vi < k ? Math.max(0.65, 0.85 - (k - vi - 1) * 0.07) : 1; b.classList.toggle('match', b.dataset.cat === cat) })
    })
    let open = 0
    root.querySelectorAll('.bug').forEach((e) => {
      const b = B[+e.dataset.i], here = b.fixed === k, isOpen = b.since <= k && b.fixed > k
      e.className = 'bug ' + (here ? 'done' : isOpen ? 'open' : 'absent')
      e.querySelector('em').textContent = isOpen ? `open until ${V[b.fixed].version}` : ''
      if (isOpen) open++
    })
    const fixes = V[k].fixes || [], fixed = V[k].fixed ?? fixes.length
    root.querySelector('.label').hidden = !fixed && !open
    root.querySelector('.label span').textContent = `Fixed in ${V[k].version}`
    root.querySelector('.pc').textContent = open ? `${fixed}, ${open} still open` : fixed
    root.querySelector('.bugs .more').textContent = fixed > fixes.length ? `and ${fixed - fixes.length} more` : ''
  }
}
if (globalThis.customElements && !customElements.get('release-tower')) customElements.define('release-tower', ReleaseTower)
