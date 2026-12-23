/* Importar uma Ordem de Compra em PDF (PRIMAVERA, «Ordem de Compra 202-Manutenção …») para as encomendas de consumíveis.
 * Zhax 18-12-2026. O PDF tem de ter texto (não lê digitalizações). pdf.js (vendor/pdfjs, Apache-2.0) só é carregado quando se escolhe um ficheiro.
 * parsePO(items) é puro (testável em node): items = [{ str, x, y }] de todas as páginas (y de cima para baixo por página, página a página). */
(function (root) {
  'use strict';
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const num = s => { const t = String(s || '').replace(/\s/g, '').replace(/\./g, '').replace(',', '.'); const n = Number(t); return t !== '' && isFinite(n) ? n : null; };
  const day = s => { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };

  // linhas: agrupa por y (tolerância 3 pt), ordena por x
  function lines(items) {
    const L = [];
    items.filter(i => String(i.str).trim()).forEach(i => {
      let l = L.find(r => r.page === (i.page || 1) && Math.abs(r.y - i.y) <= 3);
      if (!l) { l = { page: i.page || 1, y: i.y, cells: [] }; L.push(l); }
      l.cells.push({ x: i.x, s: String(i.str).trim() });
    });
    L.forEach(l => l.cells.sort((a, b) => a.x - b.x));
    return L.sort((a, b) => a.page - b.page || b.y - a.y);   // y do PDF cresce para cima
  }
  const text = l => l.cells.map(c => c.s).join(' ');
  // valor na linha seguinte que fica por baixo do rótulo (mesma coluna, ±25 pt)
  function under(L, re) {
    for (let i = 0; i < L.length; i++) {
      const c = L[i].cells.find(c => re.test(fold(c.s)));
      if (!c) continue;
      for (let j = i + 1; j < Math.min(L.length, i + 3); j++) {
        const v = L[j].cells.find(d => Math.abs(d.x - c.x) <= 25);
        if (v) return v.s;
      }
    }
    return '';
  }

  function parsePO(items) {
    const L = lines(items), out = { poNo: '', date: '', supplier: '', extDoc: '', currency: '', total: null, lines: [], warnings: [] };
    const t0 = L.find(l => /^ordem de compra/.test(fold(text(l))));
    if (t0) out.poNo = text(t0).replace(/^ordem de compra\s*/i, '').trim();
    out.date = day(under(L, /^data$/));
    out.extDoc = under(L, /^n\.?º? ?doc\.? externo/);
    out.currency = under(L, /^moeda$/);
    const ex = L.findIndex(l => l.cells.some(c => /^exmo/.test(fold(c.s))));
    if (ex >= 0) { const x = L[ex].cells.find(c => /^exmo/.test(fold(c.s))).x; for (let j = ex + 1; j < L.length; j++) { const c = L[j].cells.find(d => Math.abs(d.x - x) <= 10); if (c) { out.supplier = c.s; break; } } }
    const tot = L.find(l => /^total \(/.test(fold(l.cells[0] && l.cells[0].s)) || l.cells.some(c => /^total \(/.test(fold(c.s))));
    if (tot) { const c = tot.cells[tot.cells.length - 1]; out.total = num(c.s); }
    // cabeçalho da tabela de artigos
    const hi = L.findIndex(l => l.cells.some(c => fold(c.s) === 'artigo') && l.cells.some(c => /^descri/.test(fold(c.s))));
    if (hi < 0) { out.warnings.push('noTable'); return out; }
    const H = L[hi].cells, col = re => { const c = H.find(h => re.test(fold(h.s))); return c ? c.x : null; };
    const X = { art: col(/^artigo$/), desc: col(/^descri/), qty: col(/^qtd/), un: col(/^un\.?$/), dt: col(/^dt\.? entrega/), pu: col(/^pr\.? unit/), cc: col(/^centro/), disc: col(/^desc\.?$/), tot: col(/^total liq/) };
    const near = (l, x, tol) => x === null ? '' : ((l.cells.filter(c => Math.abs(c.x - x) <= (tol || 20)).map(c => c.s).join(' ')) || '');
    let cur = null;
    for (let j = hi + 1; j < L.length; j++) {
      const l = L[j];
      if (l.page !== L[hi].page && l.cells.some(c => fold(c.s) === 'artigo')) continue;   // cabeçalho repetido noutra página
      if (/este documento nao serve|quadro resumo/.test(fold(text(l)))) break;
      const first = l.cells[0], isItem = first && X.art !== null && Math.abs(first.x - X.art) <= 15 && /^[A-Za-z0-9][A-Za-z0-9.\-/]{3,}$/.test(first.s);
      if (isItem) {
        const descCells = l.cells.filter(c => c !== first && c.x >= (X.desc || 0) - 5 && (X.qty === null || c.x < X.qty - 15));
        const qty = num(near(l, X.qty, 15));
        cur = { article: first.s, description: descCells.map(c => c.s).join(' '), qty, unit: near(l, X.un, 12), delivery: day(near(l, X.dt, 15)),
          unitPrice: num(near(l, X.pu, 25)), costCentre: near(l, X.cc, 15), total: num(near(l, X.tot, 30)), refs: [], _y: l.y };
        out.lines.push(cur);
        if (qty === null) out.warnings.push('qty:' + first.s);
      } else if (cur && l.cells.every(c => X.desc !== null && Math.abs(c.x - X.desc) <= 15)) {
        // continuação: a linha logo a seguir completa a descrição; as mais abaixo são referências (CO, Consulta, OT…)
        if (cur._y - l.y <= 14 && !cur.refs.length && cur._cont === undefined) { cur.description += ' ' + text(l); cur._cont = true; cur._y = l.y; }
        else cur.refs.push(text(l));
      }
    }
    out.lines.forEach(x => { delete x._y; delete x._cont; x.description = x.description.replace(/\s+/g, ' ').trim(); });
    if (!out.lines.length) out.warnings.push('noLines');
    return out;
  }

  // Lê o PDF no telemóvel (pdf.js) → items para parsePO
  async function readPdf(file) {
    const pdfjs = await import(new URL('vendor/pdfjs/pdf.min.mjs', root.location.href).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.mjs', root.location.href).href;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, items = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent();
      tc.items.forEach(i => items.push({ str: i.str, x: i.transform[4], y: i.transform[5], page: p }));
    }
    return items;
  }

  // Zhax 23-12-2026: folha de Excel (ordem de compra, lista de artigos ou catálogo) → as mesmas linhas que o PDF.
  // rows = matriz (sheet_to_json header:1). Procura a linha de cabeçalho com «descrição» (ou «artigo»/«material») e lê as colunas pelo nome.
  function parseSheet(rows) {
    const R = (rows || []).map(r => (r || []).map(c => c === null || c === undefined ? '' : c));
    const out = { poNo: '', date: '', supplier: '', extDoc: '', currency: '', total: null, lines: [], warnings: [], source: 'xlsx' };
    const n2 = v => typeof v === 'number' ? v : num(v);
    const hi = R.findIndex(r => r.some(c => /^(descri|designa|material|nome)/.test(fold(c))));
    if (hi < 0) { out.warnings.push('noTable'); return out; }
    const H = R[hi].map(fold), col = re => H.findIndex(h => re.test(h));
    const X = { art: col(/^(artigo|codigo|cod\.?|ref)/), desc: col(/^(descri|designa|material|nome)/), qty: col(/^(qtd|quant)/), un: col(/^(un\.?|unid)/),
      dims: col(/^(dimens|medida)/), pu: col(/^(pr\.? ?unit|preco unit|preco$|valor unit)/), tot: col(/^(total|valor total|valor liq)/), sup: col(/^fornec/) };
    R.slice(0, hi).forEach(r => { const t = r.map(String).join(' '); const m = /ordem de compra\s*([A-Za-z0-9./\-]+)/i.exec(t); if (m && !out.poNo) out.poNo = m[1]; });
    for (let j = hi + 1; j < R.length; j++) {
      const r = R[j], g = i => i >= 0 ? String(r[i]).trim() : '';
      const description = g(X.desc);
      if (!description) continue;
      if (/^total/.test(fold(description))) { out.total = n2(r[X.tot >= 0 ? X.tot : r.length - 1]); break; }
      const qty = X.qty >= 0 ? n2(r[X.qty]) : null;
      out.lines.push({ article: g(X.art), description, qty, unit: g(X.un), dims: g(X.dims), unitPrice: X.pu >= 0 ? n2(r[X.pu]) : null, total: X.tot >= 0 ? n2(r[X.tot]) : null,
        delivery: '', refs: [], costCentre: '', supplier: g(X.sup) });
    }
    if (!out.supplier) { const s = out.lines.map(l => l.supplier).filter(Boolean); if (s.length) out.supplier = s[0]; }
    return out;
  }

  const api = { parsePO, parseSheet, readPdf, lines, num };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.POImport = api;
})(typeof window !== 'undefined' ? window : globalThis);
