/* Fecho do turno (Zhax 23-12-2026), igual nas duas apps (Moagem de Milho e Silos de Grão).
 * No logout, cada separador diz se ficou tudo registado no turno. O que não ficou feito ou concluído leva o % feito e o motivo;
 * sem isso não se faz logout. Esses pontos vão no registo do logout (openPoints) e aparecem ao turno seguinte como «Pontos em aberto».
 * check = { key, tab, label, ok, pct? }  — ok=false → precisa de % feito e motivo (ou de ser resolvido no separador).
 * Os trabalhos do login com % < 100 também pedem o motivo.
 */
(function (root) {
  'use strict';
  const T = {
    pt: { title: 'Fecho do turno — separadores', ok: 'Completo', open: 'Por concluir', pct: '% feito', why: 'Motivo de não ter terminado',
      need: 'Falta o % feito e o motivo: {l}', ready: 'Todos os separadores estão completos ou com motivo.', note: 'O que ficar por concluir passa para o turno seguinte como «Ponto em aberto».',
      pointsTitle: 'Pontos em aberto do turno anterior', from: 'De {s} · {by}', none: 'Sem pontos em aberto.', whyJob: 'Motivo (trabalho a {p} %)',
      tab_stops: 'Paragens', tab_grain: 'Grão', tab_products: 'Produtos', tab_qc: 'CQ', tab_maint: 'Manutenção', tab_fssc: 'FSSC', tab_jobs: 'Trabalhos', tab_intake: 'Recepção', tab_silos: 'Silos' },
    en: { title: 'Shift close — tabs', ok: 'Complete', open: 'Not finished', pct: '% done', why: 'Reason for not finishing',
      need: 'Missing % done and reason: {l}', ready: 'All tabs are complete or have a reason.', note: 'Anything not finished goes to the next shift as an “Open point”.',
      pointsTitle: 'Open points from the previous shift', from: 'From {s} · {by}', none: 'No open points.', whyJob: 'Reason (job at {p} %)',
      tab_stops: 'Stoppages', tab_grain: 'Grain', tab_products: 'Products', tab_qc: 'QC', tab_maint: 'Maintenance', tab_fssc: 'FSSC', tab_jobs: 'Jobs', tab_intake: 'Intake', tab_silos: 'Silos' }
  };
  const num = v => { const s = String(v === undefined || v === null ? '' : v).trim().replace(',', '.'); if (s === '') return null; const n = Number(s); return isFinite(n) ? n : NaN; };
  const okPct = v => typeof v === 'number' && isFinite(v) && v >= 0 && v <= 100;

  // Puro: dos checks e dos valores escritos → pontos em aberto e o que falta
  function collect(checks, vals) {
    const missing = [], points = [];
    (checks || []).filter(c => !c.ok).forEach(c => {
      const v = (vals || {})[c.key] || {}, p = c.pct !== undefined && c.pct !== null ? c.pct : num(v.pct), why = String(v.why || '').trim();
      if (!okPct(p) || !why) { missing.push(c); return; }
      points.push({ key: c.key, tab: c.tab, label: c.label, pct: p, reason: why });
    });
    return { missing, points };
  }
  // Trabalhos do login com % < 100 → pedem motivo (check com o % já dado)
  function jobChecks(items) {
    return (items || []).filter(x => okPct(x.pct) && x.pct < 100).map((x, i) => ({ key: 'job' + (x.i !== undefined ? x.i : i), tab: 'jobs', label: x.label, ok: false, pct: x.pct }));
  }

  root.ShiftClose = function (C) {
    const t = (k, v) => { let s = (T[C.lang()] || T.pt)[k] || T.pt[k] || k; Object.keys(v || {}).forEach(x => { s = s.split('{' + x + '}').join(v[x]); }); return s; };
    const esc = C.esc, keep = {};
    function html(checks) {
      return '<div class="sc-box"><h4>' + esc(t('title')) + '</h4><table class="tbl small sc-tbl">' + (checks || []).map(c => {
        const v = keep[c.key] || {};
        return '<tr><td><b>' + esc(t('tab_' + c.tab)) + '</b><br><small>' + esc(c.label || '') + '</small></td><td>' + (c.ok ? '<span class="sc-ok">✓ ' + esc(t('ok')) + '</span>'
          : (c.pct !== undefined && c.pct !== null ? '<small>' + esc(t('whyJob', { p: String(c.pct).replace('.', ',') })) + '</small>' : '<input class="sc-pct" data-sck="' + esc(c.key) + '" inputmode="decimal" placeholder="' + esc(t('pct')) + '" value="' + esc(v.pct || '') + '" style="max-width:80px"> %') +
            '<br><input class="sc-why" data-sck="' + esc(c.key) + '" placeholder="' + esc(t('why')) + '" value="' + esc(v.why || '') + '">') + '</td></tr>';
      }).join('') + '</table><p class="small muted">' + esc(t('note')) + '</p></div>';
    }
    function vals() {
      const out = {};
      document.querySelectorAll('.sc-pct,.sc-why').forEach(el => { const k = el.dataset.sck; out[k] = out[k] || {}; out[k][el.classList.contains('sc-pct') ? 'pct' : 'why'] = el.value; });
      Object.assign(keep, out); return out;
    }
    function read(checks) { return collect(checks, vals()); }
    function missText(m) { return t('need', { l: m.map(c => t('tab_' + c.tab) + (c.label ? ' (' + c.label + ')' : '')).join('; ') }); }
    function reset() { Object.keys(keep).forEach(k => delete keep[k]); }
    // Pontos em aberto deixados pelo logout do turno anterior
    function pointsCard(lo, shiftLabel) {
      const P = (lo && lo.openPoints) || [];
      if (!P.length) return '';
      return '<section class="card sc-points"><h3>📌 ' + esc(t('pointsTitle')) + ' (' + P.length + ')</h3><p class="small muted">' + esc(t('from', { s: shiftLabel || '', by: lo.by || '' })) + '</p>' +
        P.map(p => '<div class="hold job"><b>' + esc(t('tab_' + p.tab)) + '</b> · ' + esc(p.label || '') + ' · <b>' + esc(String(p.pct).replace('.', ',')) + ' %</b><div><small>' + esc(p.reason || '') + '</small></div></div>').join('') + '</section>';
    }
    document.addEventListener('input', e => { if (e.target && e.target.dataset && e.target.dataset.sck) vals(); });
    return { html, read, missText, pointsCard, reset, t };
  };
  root.ShiftClose.collect = collect; root.ShiftClose.jobChecks = jobChecks;
  if (typeof module !== 'undefined' && module.exports) module.exports = { collect, jobChecks };
})(typeof window !== 'undefined' ? window : globalThis);
