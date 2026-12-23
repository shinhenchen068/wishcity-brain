// 畫面上的字和按鈕：站單、提示、站卡、集章、觸控搖桿。
import { IS_TOUCH } from './config.js';

const $ = (id) => document.getElementById(id);
const STAMP_KEY = 'wishcity-metaverse-stamps-v1';

export class UI {
  constructor({ onRide, onInteract }) {
    this.onRide = onRide;
    this.onInteract = onInteract;
    this.stamps = new Set();
    try { JSON.parse(localStorage.getItem(STAMP_KEY) || '[]').forEach((id) => this.stamps.add(id)); } catch { /* 沒有儲存空間也照常玩 */ }

    $('btn-stations').addEventListener('click', () => this.togglePanel());
    $('panel-close').addEventListener('click', () => this.togglePanel(false));
    $('card-close').addEventListener('click', () => this.closeCard());
    $('btn-act').addEventListener('click', () => this.onInteract());
    addEventListener('keydown', (e) => {
      if (e.key === 'e' || e.key === 'E' || e.key === ' ') { e.preventDefault(); this.onInteract(); }
      if (e.key === 'm' || e.key === 'M') this.togglePanel();
      if (e.key === 'Escape') { this.togglePanel(false); this.closeCard(); this.onSkip?.(); }
    });
    $('cine-skip').addEventListener('click', () => this.onSkip?.());
    $('btn-retry').addEventListener('click', () => this.onRetry?.());
    if (IS_TOUCH) document.body.classList.add('touch');
  }

  // 光暈開關：裝置畫不了 HDR 緩衝就不出這顆鈕
  bindGlow(glow) {
    const b = $('btn-glow');
    if (!glow.supported) return;
    const show = () => { b.textContent = glow.on ? '光暈 開' : '光暈 關'; b.setAttribute('aria-pressed', String(glow.on)); };
    b.hidden = false;
    glow.onChange = show;
    if (glow.saved) glow.set(true, { save: false });
    show();
    b.addEventListener('click', () => {
      const want = !glow.on;
      const got = glow.set(want);
      this.toast(got ? '光暈開了：會多畫一層，卡的話再按一次關掉' : (want ? '這台裝置開不了光暈' : '光暈關了'), 3200);
    });
  }

  // 模型到了幾站。全部到了，過幾秒就收起來；有沒載到的就一直留著，旁邊出「再試一次」。
  loadStatus(stations) {
    const c = stations.counts;
    const capped = c.cap < c.total && c.ready >= c.cap;   // 手機一次只載幾棟，其他的走近才換進來
    const key = `${c.ready}/${c.missing}/${c.waiting}`;
    if (key !== this._loadKey) {
      this._loadKey = key;
      const el = $('hud-load');
      let text;
      if (c.missing) text = c.waiting && !capped ? `模型 ${c.ready}／${c.total} 載入中… · ${c.missing} 站沒載到` : `有 ${c.missing} 站的模型沒載到（看站單）`;
      else if (c.ready === c.total) text = `模型 ${c.total}／${c.total} 都到了`;
      else if (capped) text = `模型 ${c.ready}／${c.total} · 走近的站才載`;
      else text = `模型 ${c.ready}／${c.total} 載入中…`;
      el.textContent = text;
      el.classList.toggle('warn', c.missing > 0);
      el.classList.remove('gone');
      clearTimeout(this._loadTimer);
      if (!c.missing && c.ready === c.total) this._loadTimer = setTimeout(() => el.classList.add('gone'), 5000);
      $('btn-retry').hidden = !c.missing;
    }
    for (const st of stations.list) {
      const row = this._rows?.get(st.id);
      if (!row) continue;
      const text = st.state === 'ready' ? '' : st.state === 'missing' ? `模型沒載到${st.loadError ? `（伺服器回 ${st.loadError}）` : ''}` : st.state === 'loading' ? '載入中…' : capped ? '走近才載' : '排隊中';
      if (text === row.text) continue;
      row.text = text;
      row.state.textContent = text;
      row.state.classList.toggle('warn', st.state === 'missing');
    }
  }

  setWorld(meta, stations) {
    this.total = stations.length;
    $('hud-sub').textContent = `願城環線 · ${stations.length} 站 · 第 ${meta.class} 班（${meta.updated}）`;
    const list = $('station-list');
    list.textContent = '';
    for (const st of [...stations].sort((a, b) => b.data.no - a.data.no)) {
      const li = document.createElement('li');
      li.dataset.id = st.id;
      const no = document.createElement('span');
      no.className = 'no';
      no.textContent = String(st.data.no).padStart(2, '0');
      const body = document.createElement('div');
      body.className = 'body';
      const name = document.createElement('strong');
      name.textContent = st.data.name;
      const blurb = document.createElement('small');
      blurb.textContent = st.data.blurb || '';
      const state = document.createElement('em');   // 這一站的模型到了沒（到了就空著）
      body.append(name, state, blurb);
      (this._rows ||= new Map()).set(st.id, { li, state, text: '' });
      const go = document.createElement('button');
      go.type = 'button';
      go.textContent = '搭車去';
      go.addEventListener('click', () => this.onRide(st));
      li.append(no, body, go);
      list.append(li);
    }
    this._renderStamps();
  }

  _renderStamps() {
    $('hud-stamps').textContent = `集章 ${this.stamps.size} / ${this.total ?? 0}`;
    document.querySelectorAll('#station-list li').forEach((li) => li.classList.toggle('stamped', this.stamps.has(li.dataset.id)));
  }

  stamp(id) {
    if (this.stamps.has(id)) return false;
    this.stamps.add(id);
    try { localStorage.setItem(STAMP_KEY, JSON.stringify([...this.stamps])); } catch { /* 存不了就只記在這一次 */ }
    this._renderStamps();
    return true;
  }

  togglePanel(open) {
    const p = $('panel');
    p.classList.toggle('open', open ?? !p.classList.contains('open'));
  }

  showCard(st, extra) {
    const d = st.data;
    $('card-no').textContent = `願城環線 · 第 ${d.no} 站`;
    $('card-name').textContent = d.name;
    $('card-blurb').textContent = d.blurb || '';
    $('card-play').textContent = extra || d.play || '';
    $('card-play').hidden = !(extra || d.play);
    $('card-rough').textContent = d.rough ? `還不像的地方：${d.rough}` : '';
    $('card-rough').hidden = !d.rough;
    const src = $('card-source');
    if (d.source?.url) { src.href = d.source.url; src.textContent = `來源：${d.source.label}`; src.hidden = false; } else src.hidden = true;
    $('card').classList.add('open');
  }

  closeCard() { $('card').classList.remove('open'); }

  hint(text) {
    const h = $('hint');
    if (h.textContent !== text) h.textContent = text;
    h.classList.toggle('show', !!text);
  }

  act(label) {
    const b = $('btn-act');
    b.hidden = !label;
    if (label) b.textContent = label;
  }

  toast(text, ms = 2600) {
    const t = $('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(this._toast);
    this._toast = setTimeout(() => t.classList.remove('show'), ms);
  }

  fade(on) {
    const f = $('fade');
    f.classList.toggle('on', on);
    return new Promise((r) => setTimeout(r, 380));
  }

  loaded() { $('loading').classList.add('done'); }

  // 電影模式：上下黑邊＋字幕
  cine(on, text = '') {
    document.body.classList.toggle('cine', on);
    $('cine-text').textContent = on ? text : '';
  }

  // 觸控搖桿：按住左下角圓盤拖動
  bindStick(vec) {
    const base = $('stick'), knob = $('stick-knob');
    let id = null, cx = 0, cy = 0;
    const R = 46;
    const set = (x, y) => {
      const len = Math.hypot(x, y) || 1;
      const k = Math.min(1, len / R);
      vec.set((x / len) * k, (-y / len) * k);
      knob.style.transform = `translate(${(x / len) * k * R}px, ${(y / len) * k * R}px)`;
    };
    base.addEventListener('pointerdown', (e) => {
      id = e.pointerId;
      base.setPointerCapture(id);
      const r = base.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      set(e.clientX - cx, e.clientY - cy);
    });
    base.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e.clientX - cx, e.clientY - cy); });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      vec.set(0, 0);
      knob.style.transform = '';
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }
}
