// Rascunhos dos formulários (Zhax, 14-12-2026): o que se escreve fica no ecrã até «Cancelar» ou até gravar com sucesso.
// Typed figures stay on screen across re-draws (refreshes, failed saves) until Cancel or a successful save.
// - Guarda só o que a pessoa escreveu (eventos input/change), nunca PIN (password) nem ficheiros.
// - Repõe depois de cada desenho, só se o campo voltou vazio ou ao valor que tinha quando se começou a escrever
//   (assim um campo que a app mudou de propósito, ex. o dia do turno, não é sobreposto).
// - Uma escrita na base de dados até 20 s depois de carregar em Gravar apaga os rascunhos desse separador.
// - Junta «Cancelar» ao lado de cada botão de gravar que ainda não o tenha: apaga os rascunhos do cartão e redesenha.
(function (root) {
  'use strict';
  const SKIP = 'input[type="password"],input[type="file"],input[type="hidden"],input[type="button"],input[type="submit"],[data-nodraft]';
  const BOX = 'form,.card,.sheet-card,section,details';
  const SAVE_RE = /save|^login$|^logout$|^shiftlogin$|^shiftlogout$/i;
  let cfg = null, store = {}, pending = null;

  const view = () => { try { return String(cfg.view() || ''); } catch (e) { return ''; } };
  const bucket = () => (store[view()] = store[view()] || {});
  function key(el) {
    if (el.type === 'radio') return el.name ? 'r:' + el.name + '=' + el.value : null;
    if (el.id) return '#' + el.id;
    if (el.name) return 'n:' + el.name;
    const ds = el.dataset || {}, d = Object.keys(ds).sort().map(k => k + '=' + ds[k]).join('&');
    return d ? 'd:' + String(el.className || '').split(' ')[0] + '?' + d : null;
  }
  const val = el => (el.type === 'checkbox' || el.type === 'radio') ? (el.checked ? '1' : '0') : String(el.value);
  function put(el, v) {
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = v === '1'; else el.value = v;
  }
  const roots = () => cfg.roots.map(s => document.querySelector(s)).filter(Boolean);
  const inRoots = el => roots().some(r => r.contains(el));
  const fields = c => Array.prototype.slice.call(c.querySelectorAll('input,select,textarea')).filter(e => !e.matches(SKIP) && !(cfg.skip && e.matches(cfg.skip)));
  const boxOf = el => el.closest(BOX) || roots().find(r => r.contains(el)) || null;
  // valor por omissão do campo (para «só repor se ainda estiver como veio»)
  function dflt(el) {
    if (el.type === 'checkbox' || el.type === 'radio') return el.defaultChecked ? '1' : '0';
    if (el.tagName === 'SELECT') { const o = Array.prototype.find.call(el.options, x => x.defaultSelected); return o ? o.value : (el.options[0] ? el.options[0].value : ''); }
    return String(el.defaultValue || '');
  }
  function record(e) {
    const el = e.target;
    if (!cfg || !el || !el.matches || !el.matches('input,select,textarea') || el.matches(SKIP) || (cfg.skip && el.matches(cfg.skip)) || !inRoots(el)) return;
    const k = key(el); if (!k) return;
    const b = bucket();
    if (el.type === 'radio') { Object.keys(b).forEach(x => { if (x.indexOf('r:' + el.name + '=') === 0) delete b[x]; }); }
    const o = b[k] ? b[k].o : dflt(el);
    b[k] = { v: val(el), o: o };
  }
  function clearBox(box) {
    if (!box) return;
    const b = bucket();
    fields(box).forEach(el => { const k = key(el); if (k) delete b[k]; });
  }
  function restore() {
    if (!cfg) return;
    const b = store[view()]; if (!b) return;
    roots().forEach(r => fields(r).forEach(el => {
      const k = key(el), d = k && b[k]; if (!d || el.disabled) return;
      const cur = val(el);
      if (cur === d.v) return;
      if (cur === '' || cur === d.o || (el.type === 'checkbox' && cur === '0')) {
        if (el.tagName === 'SELECT' && !Array.prototype.some.call(el.options, x => x.value === d.v)) return;
        put(el, d.v);
        // um menu pode encher o seguinte (ex. categoria → códigos): avisa a app como se a pessoa o tivesse escolhido
        if (el.tagName === 'SELECT' && el.isConnected) el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }));
  }
  function actOf(btn) {
    const ds = btn.dataset || {};
    return Object.keys(ds).filter(k => /act$|action$/i.test(k)).map(k => ds[k]).concat([btn.id || '']);
  }
  // botão sem type= vale «submit» para o browser: só conta se estiver num <form>
  const isSave = btn => (btn.getAttribute('type') === 'submit' || (!btn.hasAttribute('type') && !!btn.form)) || actOf(btn).some(a => SAVE_RE.test(a)) || btn.hasAttribute('data-wsave');
  const isCancel = btn => btn.hasAttribute('data-draft-cancel') || actOf(btn).some(a => /^cancel$|cancel$/i.test(a));
  function addCancels() {
    roots().forEach(r => r.querySelectorAll('button').forEach(btn => {
      if (btn.disabled || !isSave(btn) || btn.closest('[data-nocancel]')) return;
      const box = boxOf(btn); if (!box) return;
      if (Array.prototype.some.call(box.querySelectorAll('button'), isCancel)) return;
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'btn' + (btn.classList.contains('block') ? ' block' : '');
      c.setAttribute('data-draft-cancel', '');
      c.textContent = cfg.cancelText();
      btn.insertAdjacentElement('afterend', c);
    }));
  }
  function afterRender() { restore(); addCancels(); }
  function onClick(e) {
    const btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!cfg || !btn || !inRoots(btn)) return;
    if (btn.hasAttribute('data-draft-cancel')) { e.preventDefault(); e.stopPropagation(); clearBox(boxOf(btn)); cfg.render(); return; }
    if (isCancel(btn)) { clearBox(boxOf(btn)); return; }
    if (isSave(btn)) pending = { view: view(), box: boxOf(btn), at: Date.now() };
  }
  function onSubmit(e) {
    if (!cfg || !e.target || !inRoots(e.target)) return;
    pending = { view: view(), box: e.target, at: Date.now() };
  }
  // chamada pela base de dados depois de cada escrita
  function written() {
    if (!pending || Date.now() - pending.at > 20000) { pending = null; return; }
    // Zhax 15-12-2026: gravado com sucesso → o separador fica limpo para o registo seguinte (um formulário pode ocupar vários cartões)
    delete store[pending.view];
    pending = null;
  }
  function init(c) {
    cfg = c;
    document.addEventListener('input', record, true);
    document.addEventListener('change', record, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
  }
  root.Drafts = { init, afterRender, written, clearAll: () => { store = {}; pending = null; }, _store: () => store };
})(typeof window !== 'undefined' ? window : globalThis);
