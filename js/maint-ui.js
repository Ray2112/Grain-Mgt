/* Manutenção — interface. Ficheiro igual na Prodn-Mgt e na Grain-Mgt; regras em js/maint.js (window.Maint).
 * Criada pela app com MaintUI(C):
 *   C.lang() 'pt'|'en' · C.esc(v) · C.toast(msg) · C.render() (redesenha a página)
 *   C.load() -> Promise<[registos da loja 'maint']> · C.add(rec) -> Promise (grava registo novo; a app carimba uid, dispositivo, teste)
 *   C.codes() lista de códigos FMO · C.codesSource() fonte da lista · C.lines() [{id, name}] · C.shiftNow() {day, period} · C.crewOf(day, period)
 *   C.operator() · C.setOperator(nome) · C.kpiNote (true só na Prodn-Mgt: nota sobre o diário de turno)
 *   C.pmTasks() lista de preventiva da app (js/pm-list.js): escolher ao planear; bloqueia até voltar a vencer; avisos de atraso
 *   C.extraTabs [{id, label(), view()}] separadores próprios da app (Grain-Mgt: Sensores); os seus botões usam os atributos da app
 *   Rolos (só Prodn-Mgt, C.rolls = true): C.passages() pares de rolos (js/roll-passages.js) · C.rollDefaults() horas ideais por grupo
 *   · C.rollHours() roll-hours.json (ou null) · C.rollHoursRefresh() -> Promise<bool> · C.checkPin(pin) -> {ok} · C.pinMsg(r)
 *   C.who(pin) -> Promise<{role, title} | {err}> (opcional; Moagem de Milho 2.17.0): sem nomes — só o PIN; grava o título da função
 * Eventos próprios (data-mact, data-mf, data-mp); não usa os atributos das apps. */
window.MaintUI = function (C) {
  'use strict';
  const M = window.Maint;
  const esc = C.esc;
  const isNum = x => typeof x === 'number' && isFinite(x);
  const pad = n => String(n).padStart(2, '0');
  const st = { tab: 'shift', sh: null, week: null, form: null, act: null, entries: [], loaded: false };

  const T = {
    pt: {
      // v2.20.0 (Zhax, 26-11-2026)
      t_stops: 'Avarias', gateNote: 'Introduza o PIN para começar (chefe de turno da manutenção, Supervisor ou acima).', gateGo: 'Começar', k_planned: 'Planeada', fromProd: 'Paragem da Produção', slogin: 'Login', slogout: 'Logout', sLoginBtn: 'Fazer login', sLogoutBtn: 'Fazer logout', loginDone: 'Login gravado', logoutDone: 'Logout gravado',
      pctDone: '% feito', pctCol: '% feito', itemsPlanned: 'Planeado no login', noItems: 'Nada planeado no login.', comments: 'Comentários', readOnly: 'Só leitura.',
      pmPlanned: 'Preventiva planeada para este turno', bdAttend: 'Avarias a atender', bdAdd: 'Mais uma avaria', mill: 'Moagem', millC: 'Moagem C', millD: 'Moagem D',
      // v2.24.0
      pmToDateTitle: 'Preventiva planeada até hoje', pmOverduePct: 'Em atraso', pmDonePct: 'Feita', pmShowList: 'Mostrar a lista da preventiva', bdTitle: 'AVARIAS A ATENDER', bdNone: 'Sem avarias a atender.',
      rfBig: 'REESTRIAGEM', rcBig: 'TROCA DE ROLOS', paTitle: 'Análise das compras', paNote: '{n} linha(s) com preço nos últimos 90 dias', paSup: 'Gasto por fornecedor', paItems: 'Artigos com mais gasto', poImport: 'Importar ordem de compra ou lista (PDF ou Excel)', poToCat: 'juntar ao catálogo', poCatNote: 'Artigos que não estão no catálogo podem ser juntados (marcados).', poCatSaved: '{n} artigo(s) juntado(s) ao catálogo', poImportNote: 'PDF da Ordem de Compra com texto (não digitalizada) ou folha de Excel com colunas Descrição, Qtd, Un., Preço: cada artigo com quantidade passa a uma encomenda depois de conferir; os novos podem entrar no catálogo.', poDup: 'Atenção: esta ordem de compra já foi importada.', poWarn: 'Avisos da leitura', poArt: 'Artigo', poDelivery: 'Entrega', poPrice: 'Preço unit.', poTotal: 'Total líquido', poTotalDoc: 'Total do documento (com IVA)', poNote: 'A encomenda não muda o stock; o stock muda quando o material chega (±).', poInCat: 'no catálogo', poFail: 'Não foi possível ler o PDF (tem de ter texto, não pode ser digitalizado).', poNoLines: 'Não encontrei artigos no PDF.', poSaved: '{n} encomenda(s) gravada(s)', invTitle: 'Inventário de consumíveis', invAuto: 'O consumo registado (consumíveis e material usado nos trabalhos) sai do stock automaticamente. Só conta se o nome e a unidade forem os do catálogo.', usedQty: 'consumido', inStock: 'Em stock', required: 'Necessário', heldPct: '% do necessário', addQty: 'Entrada (+)', subQty: 'Saída (−)',
      moveQty: 'Quantidade', ordersT: 'Encomendas', newOrder: 'Nova encomenda', ordName: 'Nome', ordDescr: 'Descrição', glose: 'N.º Glose', invNone: 'Catálogo vazio: junte artigos no Catálogo (em baixo).', reqOnlyTop: 'Necessário: PIN.',
      techs: 'N.º de técnicos', eta: 'Hora prevista de fim', consUsed: 'Consumíveis', overdueTitle: 'Preventiva em atraso', intervention: 'Intervenção feita',
      rfTitle: 'Reestriagem de rolos', rcTitle: 'Troca de rolos', rfAwait: 'Rolos à espera de reestriagem', rfFluting: 'Rolos em reestriagem', rfTest: 'Teste depois da reestriagem', rfDone: 'Testados',
      rollId: 'ID do rolo', spec: 'Especificação', diameter: 'Diâmetro (mm)', rollState: 'Estado', rs_normal: 'Normal', rs_bad: 'Mau', rs_discard: 'Abater', rfAdd: 'Juntar rolo',
      rfStart: 'Iniciar', rfEnd: 'Terminar', startedAt: 'Início', finishedAt: 'Fim', careResult: 'Resultado', cr_excellent: 'Excelente', cr_ok: 'OK', cr_bad: 'Mau', cr_redo: 'Refazer', rfTestBtn: 'Registar teste',
      rfPick: 'Rolos a reestriar neste turno', rcPick: 'Trocas a fazer neste turno', rcPlanned: 'Trocas planeadas', rcWorking: 'Em troca', rcResolved: 'Feitas', rcAdd: 'Planear troca', passage: 'Passagem',
      enteredOn: 'Data registada', people: 'N.º de pessoas', rcStart: 'Iniciar troca', rcDoneBtn: 'Troca feita', rollHoursOld: 'Horas dos rolos (registo anterior)',
      title: 'Manutenção', t_shift: 'Turno', t_work: 'Intervenções', t_pm: 'Preventiva', t_rolls: 'Rolos', t_cons: 'Consumíveis',
      prodDay: 'Dia de produção', period: 'Turno', p_D: 'Dia 07–19', p_N: 'Noite 19–07', crew: 'Turma', week: 'Semana',
      save: 'Gravar', cancel: 'Cancelar', saved: 'Gravado.', saveFailed: 'Não foi possível gravar.', fill: 'Falta ou inválido', none: 'Sem registos.',
      void: 'Anular', voidReason: 'Motivo da anulação', voided: 'Anulado.', name: 'Nome', by: 'Registado por', loading: 'A carregar…',
      technicians: 'Técnicos de serviço', notes: 'Notas de passagem de turno', newShift: 'Registar turno de manutenção',
      tasks: 'Tarefas do turno', taskPick: 'Tarefa', tk_breakdown: 'Atender avaria(s)', tk_preventive: 'Manutenção preventiva', breakdownDesc: 'Descrição',
      tk_inspection: 'Inspecção', tk_cleaning: 'Limpeza', tk_lubrication: 'Lubrificação', tk_other: 'Outra', pmTaskPick: 'Tarefa de preventiva', addPmJob: 'Juntar trabalho de preventiva', pmJobsPlanned: '{n} trabalho(s) de preventiva planeado(s) nesta semana.',
      addBreakdown: 'Mais uma avaria', addTask: 'Mais uma tarefa', toPm: 'Escolha as tarefas de preventiva.', t_catalog: 'Catálogo', newItem: 'Novo artigo',
      dims: 'Dimensões', descr: 'Descrição', editItem: 'Editar', removeItem: 'Retirar', removed: 'Retirado do catálogo.', catPick: 'Do catálogo', catFree: '— outro (escrever)',
      sumStops: 'Paragens', sumMin: 'min de paragem', sumWork: 'Intervenções', sumCons: 'Consumíveis',
      notInKpi: 'Registos de manutenção separados do diário de turno: estes minutos não entram no indicador de 72 min/dia.',
      newStop: 'Nova paragem', category: 'Categoria', c_Process: 'Processo', c_Breakdown: 'Avaria', c_Other: 'Outra', code: 'Código de paragem',
      stopKind: 'Tipo de paragem', k_mechanical: 'Mecânica', k_electrical: 'Eléctrica', k_process: 'Processo', k_other: 'Outra', stopAction: 'Acção tomada',
      durCalc: 'Duração: {m} min', durHint: 'A duração é calculada da hora de início e de fim.',
      line: 'Área', equipment: 'Equipamento', startTime: 'Hora de início', durationMin: 'Duração (min)', description: 'Descrição da falha',
      newWork: 'Nova intervenção', stopLink: 'Paragem associada', noLink: '— nenhuma', workType: 'Tipo', w_corrective: 'Correctiva', w_preventive: 'Preventiva',
      w_inspection: 'Inspecção', w_other: 'Outra', workDesc: 'O que foi feito', parts: 'Material usado', item: 'Artigo', qty: 'Qtd.', unit: 'Unid.',
      addPart: '+ linha de material', doneBy: 'Executado por', endTime: 'Hora de fim', pmLink: 'Trabalho preventivo', endT: 'Hora de fim', time: 'Hora',
      newPm: 'Novo trabalho preventivo', dueDate: 'Data-limite', task: 'Trabalho', responsible: 'Responsável', compliance: 'Cumprimento',
      planned: 'planeados', done: 'feitos', overdueN: 'em atraso', carried: 'de semanas anteriores',
      s_planned: 'Planeado', s_in_progress: 'Em curso', s_done: 'Feito', s_postponed: 'Adiado', s_cancelled: 'Cancelado',
      update: 'Actualizar', status: 'Estado', progressPct: 'Progresso (%)', newDue: 'Nova data-limite', note: 'Nota / motivo', overdue: 'EM ATRASO',
      daysLate: '{n} dia(s) de atraso', due: 'limite',
      rollsMissing: 'Lista de passagens de rolos por carregar (a enviar por Zhax). As verificações e trocas ficam disponíveis quando a lista estiver na app.',
      passage: 'Passagem', condition: 'Estado dos rolos', r_good: 'Ainda bom', r_due: 'Para reestriar', r_critical: 'Estado crítico',
      lastChange: 'Desde', days: 'dias', fluteSpec: 'Estriagem', refluted: 'Reestriado', check: 'Inspecção', change: 'Troca / reestriagem',
      date: 'Data', reason: 'Motivo', rr_scheduled: 'Horas atingidas', rr_wear: 'Desgaste', rr_damage: 'Dano', rr_other: 'Outro',
      register: 'Registo de reestriagem', trocas: 'trocas', avgHours: 'média entre trocas', inspected: 'inspeccionado', inspectNow: 'inspecção semanal em falta',
      hoursOf: 'horas de marcha', hoursUntil: 'Horas da linha até {d} (OEE, ENGINEERING, "Hours Run")', hoursMissing: 'dias sem horas no OEE: {l} — não contados',
      hoursNone: 'Ficheiro de horas (roll-hours.json) ainda não carregado: as horas aparecem depois de ligar o Dropbox e o pipeline o enviar.',
      reload: 'Actualizar horas', missingDaysN: '{n} dia(s) sem horas', machine: 'Máquina',
      rollIds: 'IDs dos rolos', fast: 'rápido', slow: 'lento', dia: 'Diâmetro (mm)', diaFast: 'Ø rolo rápido (mm)', diaSlow: 'Ø rolo lento (mm)', measure: 'Diâmetros',
      newFast: 'ID novo — rolo rápido', newSlow: 'ID novo — rolo lento', measured: 'medido',
      brushes: 'Escovas', state: 'Estado', b_good: 'Boas', b_worn: 'Gastas', b_critical: 'Estado crítico', b_missing: 'Em falta', brushNone: 'escovas por inspeccionar',
      fAttention: 'Precisam de atenção', fAll: 'Todos os pares', noAttention: 'Nenhum par precisa de atenção nesta linha.',
      rollSet: 'Definições dos rolos', rollSetHelp: 'Horas de marcha ideais até à reestriagem e IDs dos rolos. Cada alteração pede o PIN e um motivo, e fica registada.',
      group: 'Passagem', hours: 'Horas ideais', pin: 'PIN', changeReason: 'Motivo da alteração', pinWrong: 'PIN errado ou bloqueado.', allR: 'R (todas)',
      rollId: 'ID', editIds: 'Alterar IDs', saveHours: 'Gravar horas',
      wRollCritical: 'Rolos em estado crítico: {p} (linha {l})', wRollDue: 'Rolos para reestriar: {p} (linha {l})',
      wRollInspect: 'Inspecção semanal em falta: {p} (linha {l}, {h} de {lim} h)', wBrush_critical: 'Escovas em estado crítico: {p} (linha {l})', wBrush_missing: 'Escovas em falta: {p} (linha {l})',
      t_notes: 'Notas', newNote: 'Nova nota', topic: 'Tipo', n_observation: 'Observação', n_requirement: 'Requisito', n_other: 'Outra informação', text: 'Texto',
      dayNotes: 'Notas do dia',
      newCons: 'Novo consumível', purpose: 'Para quê / onde', totShift: 'Total do turno', totDay: 'Total do dia',
      wPm: 'Preventiva em atraso: {eq} — {task} (limite {d}, {n} dia(s))', wPmTasks: 'Lista de preventiva: {n} tarefa(s) em atraso',
      pmDone: 'Registar feita', pmDoneMany: 'Registar várias como feitas', pmDoneSel: 'Escolha as tarefas feitas', doneOn: 'Feita em', pmTasksPick: 'Escolha pelo menos uma tarefa', pmDoneN: '{n} tarefa(s) registada(s) como feita(s).', pmDoneNote: 'Regista o que já foi feito (hoje ou antes): a tarefa deixa de estar em atraso e a próxima data conta a partir do dia em que foi feita.', selAll: 'Todas', 
      pmList: 'Lista de preventiva', pmPick: 'Da lista de preventiva', pmFree: '— trabalho fora da lista', plan: 'Planear', lastDone: 'feita', nextDue: 'próxima',
      ps_overdue: 'Em atraso', ps_due: 'Vence esta semana', ps_never: 'Sem registo (em atraso)', ps_planned: 'Planeada', ps_ok: 'Em dia', f_late: 'Em atraso', f_due: 'Para planear', f_all: 'Todas',
      fq_mensal: 'mensal', fq_trimestral: 'trimestral', fq_semestral: 'semestral', fq_anual: 'anual', pmListNote: 'Só se escolhem tarefas devidas: nunca feitas, em atraso ou que vencem na semana. Depois de feita, a tarefa fica bloqueada até voltar a vencer.',
      u_un: 'un', u_kg: 'kg', u_l: 'l', u_m: 'm', u_par: 'par', u_cx: 'cx'
    },
    en: {
      // v2.20.0 (Zhax, 26-11-2026)
      t_stops: 'Breakdowns', gateNote: 'Enter your PIN to start (maintenance shift leader, Supervisor or above).', gateGo: 'Start', k_planned: 'Planned', fromProd: 'Production stoppage', slogin: 'Login', slogout: 'Logout', sLoginBtn: 'Log in', sLogoutBtn: 'Log out', loginDone: 'Login saved', logoutDone: 'Logout saved',
      pctDone: '% done', pctCol: '% done', itemsPlanned: 'Planned at login', noItems: 'Nothing planned at login.', comments: 'Comments', readOnly: 'Read only.',
      pmPlanned: 'Preventive planned for this shift', bdAttend: 'Breakdowns to attend to', bdAdd: 'One more breakdown', mill: 'Mill', millC: 'Mill C', millD: 'Mill D',
      // v2.24.0
      pmToDateTitle: 'Preventive planned to date', pmOverduePct: 'Overdue', pmDonePct: 'Done', pmShowList: 'Show the preventive list', bdTitle: 'BREAKDOWNS TO ATTEND', bdNone: 'No breakdowns to attend.',
      rfBig: 'RE-FLUTING', rcBig: 'ROLL CHANGE', paTitle: 'Purchases analysis', paNote: '{n} priced line(s) in the last 90 days', paSup: 'Spend by supplier', paItems: 'Items with the most spend', poImport: 'Import purchase order or list (PDF or Excel)', poToCat: 'add to catalogue', poCatNote: 'Items not in the catalogue can be added (ticked).', poCatSaved: '{n} item(s) added to the catalogue', poImportNote: 'Purchase order PDF with text (not a scan) or an Excel sheet with Description, Qty, Unit, Price columns: each item with a quantity becomes an order after you check it; new items can go into the catalogue.', poDup: 'Note: this purchase order was already imported.', poWarn: 'Reading warnings', poArt: 'Article', poDelivery: 'Delivery', poPrice: 'Unit price', poTotal: 'Net total', poTotalDoc: 'Document total (with VAT)', poNote: 'An order does not change the stock; the stock changes when the material arrives (±).', poInCat: 'in catalogue', poFail: 'Could not read the PDF (it must have text, not be a scan).', poNoLines: 'No items found in the PDF.', poSaved: '{n} order(s) saved', invTitle: 'Consumables inventory', invAuto: 'Recorded usage (consumables and material used on jobs) comes off stock automatically. It only counts when the name and unit match the catalogue.', usedQty: 'used', inStock: 'In stock', required: 'Required', heldPct: '% of required', addQty: 'Add (+)', subQty: 'Remove (−)',
      moveQty: 'Quantity', ordersT: 'Orders', newOrder: 'New order', ordName: 'Name', ordDescr: 'Description', glose: 'Glose no.', invNone: 'Catalogue empty: add items in the Catalogue (below).', reqOnlyTop: 'Required: PIN.',
      techs: 'No. of technicians', eta: 'Estimated finish time', consUsed: 'Consumables', overdueTitle: 'Overdue preventive', intervention: 'Intervention done',
      rfTitle: 'Roll fluting', rcTitle: 'Roll change', rfAwait: 'Rolls awaiting fluting', rfFluting: 'Rolls being fluted', rfTest: 'Test after fluting', rfDone: 'Tested',
      rollId: 'Roll ID', spec: 'Specification', diameter: 'Diameter (mm)', rollState: 'State', rs_normal: 'Normal', rs_bad: 'Bad', rs_discard: 'Discard', rfAdd: 'Add roll',
      rfStart: 'Start', rfEnd: 'Finish', startedAt: 'Started', finishedAt: 'Finished', careResult: 'Result', cr_excellent: 'Excellent', cr_ok: 'OK', cr_bad: 'Bad', cr_redo: 'Re-do', rfTestBtn: 'Record test',
      rfPick: 'Rolls to flute this shift', rcPick: 'Changes to do this shift', rcPlanned: 'Planned changes', rcWorking: 'Being changed', rcResolved: 'Done', rcAdd: 'Plan a change', passage: 'Passage',
      enteredOn: 'Date entered', people: 'No. of people', rcStart: 'Start change', rcDoneBtn: 'Change done', rollHoursOld: 'Roll hours (previous register)',
      title: 'Maintenance', t_shift: 'Shift', t_work: 'Interventions', t_pm: 'Preventive', t_rolls: 'Rolls', t_cons: 'Consumables',
      prodDay: 'Production day', period: 'Shift', p_D: 'Day 07–19', p_N: 'Night 19–07', crew: 'Crew', week: 'Week',
      save: 'Save', cancel: 'Cancel', saved: 'Saved.', saveFailed: 'Could not save.', fill: 'Missing or invalid', none: 'No records.',
      void: 'Void', voidReason: 'Reason for voiding', voided: 'Voided.', name: 'Name', by: 'Recorded by', loading: 'Loading…',
      technicians: 'Technicians on duty', notes: 'Shift handover notes', newShift: 'Record maintenance shift',
      tasks: 'Shift tasks', taskPick: 'Task', tk_breakdown: 'Attend breakdown(s)', tk_preventive: 'Preventive maintenance', breakdownDesc: 'Description',
      tk_inspection: 'Inspection', tk_cleaning: 'Cleaning', tk_lubrication: 'Lubrication', tk_other: 'Other', pmTaskPick: 'Preventive task', addPmJob: 'Add preventive job', pmJobsPlanned: '{n} preventive job(s) planned this week.',
      addBreakdown: 'One more breakdown', addTask: 'One more task', toPm: 'Pick the preventive tasks.', t_catalog: 'Catalogue', newItem: 'New item',
      dims: 'Dimensions', descr: 'Description', editItem: 'Edit', removeItem: 'Remove', removed: 'Removed from the catalogue.', catPick: 'From the catalogue', catFree: '— other (type)',
      sumStops: 'Stoppages', sumMin: 'stop min', sumWork: 'Interventions', sumCons: 'Consumables',
      notInKpi: 'Maintenance records are separate from the shift log: these minutes do not count towards the 72 min/day KPI.',
      newStop: 'New stoppage', category: 'Category', c_Process: 'Process', c_Breakdown: 'Breakdown', c_Other: 'Other', code: 'Downtime code',
      stopKind: 'Stoppage type', k_mechanical: 'Mechanical', k_electrical: 'Electrical', k_process: 'Process', k_other: 'Other', stopAction: 'Action taken',
      durCalc: 'Duration: {m} min', durHint: 'The duration is calculated from the start and end times.',
      line: 'Area', equipment: 'Equipment', startTime: 'Start time', durationMin: 'Duration (min)', description: 'Fault description',
      newWork: 'New intervention', stopLink: 'Linked stoppage', noLink: '— none', workType: 'Type', w_corrective: 'Corrective', w_preventive: 'Preventive',
      w_inspection: 'Inspection', w_other: 'Other', workDesc: 'Work done', parts: 'Material used', item: 'Item', qty: 'Qty', unit: 'Unit',
      addPart: '+ material line', doneBy: 'Done by', endTime: 'End time', pmLink: 'Preventive job', endT: 'End time', time: 'Time',
      newPm: 'New preventive job', dueDate: 'Due date', task: 'Job', responsible: 'Responsible', compliance: 'Compliance',
      planned: 'planned', done: 'done', overdueN: 'overdue', carried: 'from earlier weeks',
      s_planned: 'Planned', s_in_progress: 'In progress', s_done: 'Done', s_postponed: 'Postponed', s_cancelled: 'Cancelled',
      update: 'Update', status: 'Status', progressPct: 'Progress (%)', newDue: 'New due date', note: 'Note / reason', overdue: 'OVERDUE',
      daysLate: '{n} day(s) late', due: 'due',
      rollsMissing: 'Roll passage list not loaded yet (to be sent by Zhax). Checks and changes become available once the list is in the app.',
      passage: 'Passage', condition: 'Roll condition', r_good: 'Still good', r_due: 'Due for re-fluting', r_critical: 'Critical state',
      lastChange: 'Since', days: 'days', fluteSpec: 'Fluting', refluted: 'Re-fluted', check: 'Inspection', change: 'Change / re-flute',
      date: 'Date', reason: 'Reason', rr_scheduled: 'Hours reached', rr_wear: 'Wear', rr_damage: 'Damage', rr_other: 'Other',
      register: 'Re-fluting register', trocas: 'changes', avgHours: 'average between changes', inspected: 'inspected', inspectNow: 'weekly inspection missing',
      hoursOf: 'run hours', hoursUntil: 'Line hours up to {d} (OEE, ENGINEERING, "Hours Run")', hoursMissing: 'days with no hours in the OEE: {l} — not counted',
      hoursNone: 'Hours file (roll-hours.json) not loaded yet: hours appear once Dropbox is connected and the pipeline sends it.',
      reload: 'Refresh hours', missingDaysN: '{n} day(s) without hours', machine: 'Machine',
      rollIds: 'Roll IDs', fast: 'fast', slow: 'slow', dia: 'Diameter (mm)', diaFast: 'Fast roll Ø (mm)', diaSlow: 'Slow roll Ø (mm)', measure: 'Diameters',
      newFast: 'New ID — fast roll', newSlow: 'New ID — slow roll', measured: 'measured',
      brushes: 'Brushes', state: 'State', b_good: 'Good', b_worn: 'Worn', b_critical: 'Critical state', b_missing: 'Missing', brushNone: 'brushes not inspected',
      fAttention: 'Need attention', fAll: 'All pairs', noAttention: 'No pair needs attention on this line.',
      rollSet: 'Roll settings', rollSetHelp: 'Ideal run hours until re-fluting, and roll IDs. Each change needs a PIN and a reason, and is recorded.',
      group: 'Passage', hours: 'Ideal hours', pin: 'PIN', changeReason: 'Reason for change', pinWrong: 'Wrong or locked PIN.', allR: 'R (all)',
      rollId: 'ID', editIds: 'Change IDs', saveHours: 'Save hours',
      wRollCritical: 'Rolls in critical state: {p} (line {l})', wRollDue: 'Rolls due for re-fluting: {p} (line {l})',
      wRollInspect: 'Weekly inspection missing: {p} (line {l}, {h} of {lim} h)', wBrush_critical: 'Brushes in critical state: {p} (line {l})', wBrush_missing: 'Brushes missing: {p} (line {l})',
      t_notes: 'Notes', newNote: 'New note', topic: 'Type', n_observation: 'Observation', n_requirement: 'Requirement', n_other: 'Other information', text: 'Text',
      dayNotes: 'Notes of the day',
      newCons: 'New consumable', purpose: 'Purpose / where', totShift: 'Shift total', totDay: 'Day total',
      wPm: 'Preventive job overdue: {eq} — {task} (due {d}, {n} day(s))', wPmTasks: 'Preventive list: {n} task(s) overdue',
      pmDone: 'Record done', pmDoneMany: 'Record several as done', pmDoneSel: 'Tick the tasks done', doneOn: 'Done on', pmTasksPick: 'Pick at least one task', pmDoneN: '{n} task(s) recorded as done.', pmDoneNote: 'Records what has already been done (today or earlier): the task stops being overdue and the next date counts from the day it was done.', selAll: 'All', 
      pmList: 'Preventive list', pmPick: 'From the preventive list', pmFree: '— job not on the list', plan: 'Plan', lastDone: 'done', nextDue: 'next',
      ps_overdue: 'Overdue', ps_due: 'Due this week', ps_never: 'No record (overdue)', ps_planned: 'Planned', ps_ok: 'Up to date', f_late: 'Overdue', f_due: 'To plan', f_all: 'All',
      fq_mensal: 'monthly', fq_trimestral: 'quarterly', fq_semestral: 'half-yearly', fq_anual: 'annual', pmListNote: 'Only due tasks can be picked: never done, overdue or due in the week. Once done, a task is locked until it is due again.',
      u_un: 'pcs', u_kg: 'kg', u_l: 'l', u_m: 'm', u_par: 'pair', u_cx: 'box'
    }
  };
  function t(k, v) {
    let s = (T[C.lang()] || T.pt)[k] || T.pt[k] || k;
    if (v) Object.keys(v).forEach(x => { s = s.split('{' + x + '}').join(v[x]); });
    return s;
  }
  const ddmm = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
  const hhmm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const nf = v => { const n = M.num(v); return isNum(n) ? (C.lang() === 'pt' ? String(n).replace('.', ',') : String(n)) : '—'; };
  const BD_KINDS = ['mechanical', 'electrical', 'process', 'other'];   // Zhax 16-12-2026: como na Moagem de Milho
  const bdWhere = b => b.area ? lineName(b.area) + (b.kind ? ' · ' + t('k_' + b.kind) : '') : t('mill' + b.mill);   // registos antigos: Moagem C / D
  const lineName = id => { const l = C.lines().find(x => x.id === id); return l ? l.name : (id || ''); };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const opt = (v, cur, label) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`;
  const fld = (label, inner, req) => `<label class="mt-f${req ? ' mt-req' : ''}">${esc(label)}${inner}</label>`;
  const inp = (k, v, extra) => `<input data-mf="${k}" value="${esc(v)}" ${extra || ''}>`;
  const area = (k, v) => `<textarea rows="2" data-mf="${k}">${esc(v)}</textarea>`;
  // v2.17.0 / v0.20.0: com C.who (Moagem de Milho) pede-se só o PIN; sem C.who (Silo Cereais) mantém-se o nome
  const byF = f => C.who ? fld(t('pin'), `<input type="password" maxlength="4" autocomplete="off" data-mf="whopin" value="">`, 1) : fld(t('by'), inp('by', f.by), 1);
  const nameF = (k, v, lab) => C.who ? '' : fld(t(lab), inp(k, v), 1);
  const lineSel = cur => `<select data-mf="lineId"><option value="">—</option>${C.lines().map(l => opt(l.id, cur, l.name)).join('')}</select>`;

  // Hora de um turno → ms locais: no turno N, horas antes das 07:00 são do dia seguinte
  function shiftMs(day, period, hm) {
    if (!/^\d{2}:\d{2}$/.test(hm || '')) return null;
    let d = day;
    if (period === 'N' && hm < '07:00') d = M.addDays(day, 1);
    const [y, m, dd] = d.split('-').map(Number), [h, mi] = hm.split(':').map(Number);
    return new Date(y, m - 1, dd, h, mi).getTime();
  }
  // Zhax 18-12-2026: tudo o que se grava entre o login e o logout pertence a esse turno. Com login de manutenção aberto
  // (sem logout) neste telemóvel, vale esse turno; senão o turno aberto da produção / a hora (C.shiftNow). Assumido: 24 h no máximo.
  function nowShift() {
    const eff = M.effective ? M.effective(st.entries || []) : (st.entries || []);
    const li = eff.filter(e => e && e.kind === 'mLogin' && e.prodDay && e.period).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
    if (li && Date.now() - (li.t || 0) < 24 * 3600000 && !eff.some(e => e && e.kind === 'mLogout' && e.prodDay === li.prodDay && e.period === li.period)) return { day: li.prodDay, period: li.period };
    return Object.assign({}, C.shiftNow());
  }
  function sh() { if (!st.sh) st.sh = nowShift(); return st.sh; }
  function week() { if (!st.week) st.week = M.weekOf(sh().day); return st.week; }

  // ---------- dados ----------
  async function reload() {
    try { st.entries = (await C.load()) || []; st.loaded = true; } catch (e) { console.warn('maint load', e); }
  }
  async function save(rec, msgOk) {
    const s = sh(), now = Date.now();
    const full = Object.assign({ prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period),
      t: now, date: today(), time: hhmm(now) }, rec);
    try { await C.add(full); } catch (e) { C.toast(t('saveFailed')); return false; }
    if (rec.by) C.setOperator(rec.by);
    st.form = null; st.act = null;
    await reload(); C.toast(msgOk || t('saved')); C.render();
    return true;
  }
  // v2.9.0 / v0.14.0 (Zhax, 14-11-2026): nomes da lista de preventiva em inglês quando a app está em inglês (as listas vêm das folhas em português)
  const PM_EN = [
    ['Moinho de Rolos - Linha C (Milho)', 'Roller mill - Line C (maize)'], ['Moinho de Martelos', 'Hammer mill'], ['Moinho Martelo', 'Hammer mill'],
    ['Moinho de Rolo', 'Roller mill'], ['Moinho Rolos', 'Roller mill'], ['Controlo Plansifter', 'Plansifter control'], ['Control Plansifter', 'Plansifter control'],
    ['Extratores de escalas', 'Scale extractors'], ['Extratores escalas', 'Scale extractors'], ['Extrator de Escala', 'Scale extractor'], ['Extrator Escala', 'Scale extractor'],
    ['Parafuso Sem-fim Tubular', 'Tubular screw conveyor'], ['Parafuso Sem Fim Tubular', 'Tubular screw conveyor'], ['Quadros eletricos', 'Electrical panels'],
    ['Quadro Elétrico', 'Electrical panel'], ['Quadro Eletrico', 'Electrical panel'], ['Separador Magnético de Metais', 'Magnetic metal separator'],
    ['Separador magnético de Metais', 'Magnetic metal separator'], ['Separador de Grão', 'Grain separator'], ['Separador Grão', 'Grain separator'],
    ['Transportador Horizontal', 'Horizontal conveyor'], ['Transportador de Corrente', 'Chain conveyor'], ['Flow balança', 'Flow balancer'],
    ['Detector Metais', 'Metal detector'], ['Elevador de Alcatruzes', 'Bucket elevator'], ['Silo de Filtragem', 'Filter silo'], ['Valvula Tripla', 'Three-way valve'],
    ['Ventilador de Extração', 'Extraction fan'], ['Ventilador Extração', 'Extraction fan'], ['Ventilador', 'Fan'], ['Elevador', 'Elevator'], ['Eclusa', 'Rotary valve'],
    ['Balanças', 'Scales'], ['Balança', 'Scale'], ['Filtro', 'Filter'], ['Eléctrico', 'Electrical'], ['Mecânico', 'Mechanical'],
    [' · par ', ' · pair '], ['estrias/cm', 'flutes/cm'], ['ângulo', 'angle'], ['Alimentação Moagem', 'Mill feed'], ['Recepcão', 'Reception'], ['Recepção', 'Reception'], ['REVOLTEIO', 'TURNING'], ['Piso ', 'Floor ']
  ];
  const pmName = s => C.lang() !== 'en' || !s ? s : PM_EN.reduce((x, [pt, en]) => x.split(pt).join(en), String(s)).replace(/ - P(\d)\b/g, ' - Floor $1');
  function errs(list) { if (list.length) { C.toast(t('fill') + ': ' + list.map(x => t(x)).join(', ')); return true; } return false; }

  // ---------- avisos (app e cartão da página inicial) ----------
  // Contexto dos rolos: horas da linha (roll-hours.json) e horas ideais em vigor (lista mestre + Definições)
  function rollCtx() { return { hours: C.rollHours ? C.rollHours() : null, limits: M.effectiveLimits(C.rollDefaults ? C.rollDefaults() : {}, st.entries), pmTasks: C.pmTasks ? C.pmTasks() : null }; }
  function warnings() { return M.warnings(st.entries, C.passages(), today(), rollCtx()); }
  const WT = { roll_critical: 'wRollCritical', roll_due: 'wRollDue', roll_inspect: 'wRollInspect', brush_critical: 'wBrush_critical', brush_missing: 'wBrush_missing' };
  function warnText(w) {
    if (w.type === 'pm_overdue') return t('wPm', { eq: pmName(w.equipment), task: pmName(w.task), d: ddmm(w.due), n: w.daysLate });
    if (w.type === 'pm_tasks_overdue') return t('wPmTasks', { n: w.n }) + ': ' + w.items.slice(0, 3).map(x => x.code).join(', ') + (w.n > 3 ? '…' : '');
    const s = t(WT[w.type] || 'wRollDue', { p: pmName(w.name || w.passageId), l: w.lineId, h: nf(w.hours), lim: nf(w.limit) });
    return (w.hours === null || w.hours === undefined ? s.replace(/, [^,]*— de [^)]*\)/, ')').replace(/, [^,]*— of [^)]*\)/, ')') : s) + (w.note ? ' — ' + w.note : '');
  }
  function banners() {
    return warnings().map(w => `<div class="mt-bn ${w.level === 'warn' ? 'mt-amb' : 'mt-bad'}" data-mact="tab" data-v="${w.type === 'pm_overdue' || w.type === 'pm_tasks_overdue' ? 'shift' : 'rolls'}">${w.type === 'pm_overdue' ? '⏰' : '⚙'} ${esc(warnText(w))}</div>`).join('');
  }

  // ---------- vista ----------
  function view() {
    if (!st.loaded) { reload().then(C.render); return `<section class="card"><p>${esc(t('loading'))}</p></section>`; }
    const extra = C.extraTabs || [];   // separadores próprios da app (ex.: Sensores na Grain-Mgt): [{id, label(), view()}]
    // v2.9.0 / v0.14.0: intervenções dentro de Paragens
    // v2.20.0 (Zhax, 26-11-2026): Turno, Avarias, Rolos, Consumíveis (com o Catálogo); a preventiva em atraso aparece no Turno
    const OLD = { pm: 'shift', notes: 'shift', work: 'stops', catalog: 'cons' };
    if (OLD[st.tab]) st.tab = OLD[st.tab];
    const tabs = ['shift', 'stops'].concat(C.rolls ? ['rolls'] : []).concat(extra.map(x => x.id)).concat(['cons']);
    if (tabs.indexOf(st.tab) < 0 && !(st.tab === 'rollset' && C.rolls)) st.tab = 'shift';
    const s = sh();
    const head = `<section class="card"><h2>${esc(t('title'))}</h2>
      <div class="mt-tabs">${tabs.map(k => { const x = extra.find(y => y.id === k); return `<button type="button" class="btn small ${st.tab === k ? 'primary' : ''}" data-mact="tab" data-v="${esc(k)}">${esc(x ? x.label() : t('t_' + k))}</button>`; }).join('')}</div>
      ${st.tab === 'rollset' || extra.some(x => x.id === st.tab) ? '' : `<div class="grid2">${fld(t('prodDay'), `<input type="date" id="mDay" value="${esc(s.day)}">`)}
        ${fld(t('period'), `<select id="mPeriod">${opt('D', s.period, t('p_D'))}${opt('N', s.period, t('p_N'))}</select>`)}</div>
        <p class="mt-sub">${esc(t('crew'))} ${esc(C.crewOf(s.day, s.period) || '—')}</p>`}</section>`;
    const ex = extra.find(x => x.id === st.tab);
    const body = ex ? ex.view() : { shift: vShift2, stops: vStops, rolls: vRolls2, rollset: vRollSet, cons: () => vInventory() + vCons() + vCatalog() }[st.tab]();
    return banners() + head + body;
  }
  function voidBox(uid) {
    if (!st.act || st.act.uid !== uid) return `<button type="button" class="btn small" data-mact="voidask" data-uid="${esc(uid)}">${esc(t('void'))}</button>`;
    return `<div class="mt-box">${fld(t('voidReason'), `<textarea rows="2" data-mf="vreason">${esc(st.act.reason || '')}</textarea>`, 1)}
      ${C.who ? fld(t('pin'), `<input type="password" maxlength="4" autocomplete="off" data-mf="vpin">`, 1) : fld(t('name'), `<input data-mf="vby" value="${esc(st.act.by || C.operator())}">`, 1)}
      <button type="button" class="btn small primary" data-mact="voidsave">${esc(t('save'))}</button>
      <button type="button" class="btn small" data-mact="cancel">${esc(t('cancel'))}</button></div>`;
  }
  const meta = r => `<small class="mt-sub">${esc(hhmm(r.t))} · ${esc(t('crew'))} ${esc(r.crew || '—')} · ${esc(r.by || '')}</small>`;
  const saveBtns = act => `<div class="row"><button type="button" class="btn primary" data-mact="${act}">${esc(t('save'))}</button>
    <button type="button" class="btn" data-mact="cancel">${esc(t('cancel'))}</button></div>`;
  const newBtn = (form, label) => st.form ? '' : `<button type="button" class="btn primary" data-mact="new" data-v="${form}">＋ ${esc(label)}</button>`;
  const shiftSum = () => M.shiftSummary(st.entries, sh().day, sh().period);

  // ----- turno -----
  function vShift() {
    const sm = shiftSum(), f = st.form && st.form.kind === 'shift' ? st.form : null;
    return `<section class="card"><div class="mt-kpi"><div><b>${sm.stops.length}</b><span>${esc(t('sumStops'))}</span></div>
        <div><b>${sm.stopMin}</b><span>${esc(t('sumMin'))}</span></div><div><b>${sm.works.length}</b><span>${esc(t('sumWork'))}</span></div>
        <div><b>${sm.consumables.length}</b><span>${esc(t('sumCons'))}</span></div></div>
      <p class="mt-sub">${M.CATEGORIES.map(c => esc(t('c_' + c)) + ' ' + sm.byCat[c] + ' min').join(' · ')}</p>
      ${f ? `<div class="mt-box"><div class="mt-req">${esc(t('tasks'))}</div>${f.tasks.map((x, i) => `<div class="mt-box">
          ${fld(t('taskPick'), `<select data-mtask="${i}|type"><option value="">—</option>${M.SHIFT_TASKS.map(k => opt(k, x.type, t('tk_' + k))).join('')}</select>`, 1)}
          ${x.type === 'preventive' && pmCat().length ? fld(t('pmTaskPick'), `<select data-mtask="${i}|taskId"><option value="">—</option>${pmCat().map(c => opt(c.id, x.taskId, c.task.code + ' · ' + pmName(c.task.asset) + ' — ' + pmName(c.task.task) + (c.overdue ? ' ⏰' : ''))).join('')}</select>`, 1) : ''}
          ${x.type && x.type !== 'preventive' ? fld(t('breakdownDesc'), `<textarea rows="2" data-mtask="${i}|description">${esc(x.description || '')}</textarea>`, M.TASK_NEEDS_DESC.indexOf(x.type) >= 0) : ''}
          ${f.tasks.length > 1 ? `<button type="button" class="btn small" data-mact="taskrm" data-v="${i}">✕</button>` : ''}</div>`).join('')}
        <div class="row"><button type="button" class="btn small" data-mact="taskadd" data-v="breakdown">＋ ${esc(t('addBreakdown'))}</button>
          <button type="button" class="btn small" data-mact="taskadd" data-v="preventive">＋ ${esc(t('addPmJob'))}</button>
          <button type="button" class="btn small" data-mact="taskadd" data-v="">＋ ${esc(t('addTask'))}</button></div>
        ${fld(t('notes'), area('notes', f.notes))}${byF(f)}${saveBtns('saveshift')}</div>` : newBtn('shift', t('newShift'))}</section>
      <section class="card">${sm.shifts.map(r => `<div class="mt-item">${(r.tasks || []).map(x => `<div><b>${esc(t('tk_' + x.type))}</b>${x.pmLabel ? ': ' + esc(pmName(x.pmLabel)) : ''}${x.description ? ': ' + esc(x.description) : ''}</div>`).join('')}${r.technicians ? `<b>${esc(t('technicians'))}:</b> ${esc(r.technicians)}` : ''}
        ${r.notes ? `<div>${esc(r.notes)}</div>` : ''}${meta(r)}<div>${voidBox(r.uid)}</div></div>`).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }

  // ===== v2.20.0 (Zhax, 26-11-2026): login e logout por secção (turno, reestriagem, troca de rolos) =====
  // Login gravado fica só de leitura; logout pede o % feito de cada item planeado no login, comentários e PIN.
  const pctInputs = items => items.length ? `<table class="mt-t"><tr><td><b>${esc(t('itemsPlanned'))}</b></td><td><b>${esc(t('pctCol'))}</b></td></tr>${items.map((x, i) =>
    `<tr><td>${esc(x)}</td><td><input data-mpct="${i}" inputmode="decimal" placeholder="0–100" style="max-width:80px" value="${esc((st.form.pcts || [])[i] || '')}"></td></tr>`).join('')}</table>` : `<p class="mt-sub">${esc(t('noItems'))}</p>`;
  function secItems(sec, li) {
    if (!li) return [];
    if (sec === 'shift') return (li.pm || []).map(x => x.label).concat((li.bds || []).map(b => bdWhere(b) + ': ' + b.description));
    return (li.items || []).map(x => x.label);
  }
  function secBlock(sec, loginExtra, loginForm) {
    const s = sh(), L = M.secLog(st.entries, sec, s.day, s.period), f = st.form;
    const title = `<h3>${esc(sec === 'shift' ? t('t_shift') : sec === 'flute' ? t('rfTitle') : t('rcTitle'))}</h3>`;
    if (!L.login) {
      // Zhax 23-12-2026: o login de turno da manutenção pede o PIN antes de começar (chefe de turno da manutenção, Supervisor e acima)
      if (f && f.kind === 'secGate' && f.sec === sec) return `<section class="card">${title}<div class="mt-box"><h4>${esc(t('slogin'))}</h4><p class="mt-sub">${esc(t('gateNote'))}</p>${fld(t('pin'), `<input type="password" maxlength="4" autocomplete="off" data-mf="whopin" value="">`, 1)}
        <div class="row"><button type="button" class="btn primary" data-mact="secgate">${esc(t('gateGo'))}</button><button type="button" class="btn" data-mact="cancel">${esc(t('cancel'))}</button></div></div></section>`;
      if (f && f.kind === 'secLogin' && f.sec === sec) return `<section class="card">${title}<div class="mt-box"><h4>${esc(t('slogin'))}${f.gated ? ' · ' + esc(f.by) : ''}</h4>${loginForm(f)}${fld(t('notes'), area('notes', f.notes))}${f.gated ? '' : byF(f)}${saveBtns('savesecin')}</div></section>`;
      return `<section class="card">${title}${st.form ? '' : `<button type="button" class="btn primary" data-mact="secin" data-v="${sec}">${esc(t('sLoginBtn'))}</button>`}</section>`;
    }
    const items = secItems(sec, L.login), li = L.login, lo = L.logout;
    const loginRO = `<div class="mt-box"><h4>${esc(t('slogin'))} · ${esc(hhmm(li.t))} · ${esc(li.by || '')}</h4>${loginExtra(li)}${li.notes ? `<div>${esc(li.notes)}</div>` : ''}</div>`;
    if (lo) return `<section class="card">${title}${loginRO}<div class="mt-box"><h4>${esc(t('slogout'))} · ${esc(hhmm(lo.t))} · ${esc(lo.by || '')}</h4>
      ${(lo.items || []).map(x => `<div>${esc(x.label)}: <b>${esc(nf(x.pct))} %</b></div>`).join('') || `<p class="mt-sub">${esc(t('noItems'))}</p>`}${lo.comments ? `<div>${esc(lo.comments)}</div>` : ''}<p class="mt-sub">${esc(t('readOnly'))}</p></div></section>`;
    const lf = f && f.kind === 'secLogout' && f.sec === sec;
    return `<section class="card">${title}${loginRO}${lf ? `<div class="mt-box"><h4>${esc(t('slogout'))}</h4>${pctInputs(items)}${fld(t('comments'), area('comments', f.comments))}${byF(f)}${saveBtns('savesecout')}</div>`
      : st.form ? '' : `<button type="button" class="btn" data-mact="secout" data-v="${sec}">${esc(t('sLogoutBtn'))}</button>`}</section>`;
  }
  async function saveSecIn() {
    const f = st.form, s = sh(), now = Date.now(), K = { shift: 'mLogin', flute: 'rfLogin', change: 'rcLogin' }[f.sec];
    if (f.sec === 'shift') {
      const CAT = pmCat(), pm = f.pm.map(id => CAT.find(c => c.id === id)).filter(Boolean);
      // Zhax 16-12-2026: área (Recepção, Limpeza, Armazenagem, Transferência) e tipo (mecânica, eléctrica, processo, outra); sem n.º de técnicos
      const bds = f.bds.filter(b => b.area || b.kind || String(b.description || '').trim());
      const bad = []; if (bds.some(b => !C.lines().some(l => l.id === b.area))) bad.push('line'); if (bds.some(b => BD_KINDS.indexOf(b.kind) < 0)) bad.push('stopKind');
      if (bds.some(b => !String(b.description || '').trim())) bad.push('breakdownDesc'); if (bad.length) return errs(bad);
      // cada preventiva escolhida fica planeada para esta semana (se ainda não tiver trabalho em aberto), como no registo anterior
      const w = week(), due = (M.weekRange(w) || [])[1] || today();
      try {
        for (const c of pm.filter(c => !c.openJob)) await C.add({ kind: 'pmJob', prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: today(), time: hhmm(now),
          week: w, dueDate: due, lineId: null, equipment: c.task.code + ' ' + c.task.asset, task: c.task.task + ' — ' + t('fq_' + c.task.freq), taskId: c.id, taskFreq: c.task.freq, responsible: f.by, by: f.by });
      } catch (e) { C.toast(t('saveFailed')); return; }
      return save({ kind: K, pm: pm.map(c => ({ taskId: c.id, label: c.task.code + ' · ' + pmName(c.task.asset) + ' — ' + pmName(c.task.task) })),
        bds: bds.map(b => ({ area: b.area, kind: b.kind, description: String(b.description).trim(), consumables: String(b.consumables || '').trim(), eta: b.eta || '' })), notes: f.notes.trim(), by: f.by, byRole: f.byRole }, t('loginDone'));
    }
    const items = f.sec === 'flute' ? M.rollFlow(st.entries).awaiting.filter(a => f.rolls.indexOf(a.uid) >= 0).map(a => ({ ref: a.uid, label: a.rollId }))
      : M.changeFlow(st.entries).planned.filter(p => f.plans.indexOf(p.uid) >= 0).map(p => ({ ref: p.uid, label: p.passage }));
    return save({ kind: K, items, notes: f.notes.trim(), by: f.by, byRole: f.byRole }, t('loginDone'));
  }
  async function saveSecOut() {
    const f = st.form, s = sh(), L = M.secLog(st.entries, f.sec, s.day, s.period), K = { shift: 'mLogout', flute: 'rfLogout', change: 'rcLogout' }[f.sec];
    if (!L.login) return;
    const items = secItems(f.sec, L.login), pcts = items.map((x, i) => (f.pcts || [])[i]);
    if (errs(M.validateLogout(pcts, items.length))) return;
    // preventiva a 100 % no logout → registada como feita (trabalho da semana em aberto)
    if (f.sec === 'shift') {
      const open = M.pmState(st.entries, today()).filter(x => x.open), now = Date.now();
      try {
        for (const [i, x] of (L.login.pm || []).entries()) {
          const j = M.num(pcts[i]) === 100 ? open.find(o => o.job.taskId === x.taskId) : null;
          if (j) await C.add({ kind: 'pmUpdate', prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: today(), time: hhmm(now),
            jobUid: j.uid, status: 'done', progressPct: null, newDue: null, doneBy: f.by, doneOn: today(), note: t('slogout'), by: f.by });
        }
      } catch (e) { C.toast(t('saveFailed')); return; }
    }
    return save({ kind: K, loginUid: L.login.uid, items: items.map((label, i) => ({ label, pct: M.num(pcts[i]) })), comments: f.comments.trim(), by: f.by, byRole: f.byRole }, t('logoutDone'));
  }
  // ----- turno de manutenção -----
  function vShift2() {
    const CAT = pmCat();
    const loginForm = f => `<div class="mt-req">${esc(t('pmPlanned'))}</div>${CAT.filter(c => c.pickable || c.overdue).map(c =>
        `<label class="mt-chk"><input type="checkbox" data-mact="secpick" data-v="pm" data-uid="${esc(c.id)}" ${f.pm.indexOf(c.id) >= 0 ? 'checked' : ''}> ${esc(c.task.code + ' · ' + pmName(c.task.asset) + ' — ' + pmName(c.task.task))}${c.overdue ? ' ⏰' : ''}</label>`).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}
      <div class="mt-box" style="border:2px solid var(--rej,#b00020)"><h3 style="margin:0 0 6px">🔧 ${esc(t('bdTitle'))}</h3>${f.bds.map((b, i) => `<div class="mt-box"><div class="grid2">
        ${fld(t('line'), `<select data-mbd="${i}|area"><option value="">—</option>${C.lines().map(l => opt(l.id, b.area, l.name)).join('')}</select>`, 1)}
        ${fld(t('stopKind'), `<select data-mbd="${i}|kind"><option value="">—</option>${BD_KINDS.map(k => opt(k, b.kind, t('k_' + k))).join('')}</select>`, 1)}
        ${fld(t('eta'), `<input data-mbd="${i}|eta" type="time" value="${esc(b.eta || '')}">`)}</div>
        ${fld(t('breakdownDesc'), `<textarea rows="2" data-mbd="${i}|description">${esc(b.description || '')}</textarea>`, 1)}
        ${fld(t('consUsed'), `<textarea rows="2" data-mbd="${i}|consumables">${esc(b.consumables || '')}</textarea>`)}
        <button type="button" class="btn small" data-mact="bdrm" data-v="${i}">✕</button></div>`).join('')}
      <button type="button" class="btn primary small" data-mact="bdadd">＋ ${esc(t('bdAdd'))}</button></div>`;
    const extra = li => `${(li.pm || []).length ? `<div><b>${esc(t('pmPlanned'))}:</b> ${esc(li.pm.map(x => x.label).join(' | '))}</div>` : ''}
      <div class="mt-box" style="border:2px solid var(--rej,#b00020)"><h3 style="margin:0 0 6px">🔧 ${esc(t('bdTitle'))} (${(li.bds || []).length})</h3>${(li.bds || []).length ? '' : `<p class="mt-sub">${esc(t('bdNone'))}</p>`}
      ${(li.bds || []).map(b => `<div><b>${esc(bdWhere(b))}</b>: ${esc(b.description)}${b.consumables ? ' · ' + esc(t('consUsed')) + ': ' + esc(b.consumables) : ''}${b.eta ? ' · ' + esc(t('eta')) + ' ' + esc(b.eta) : ''}</div>`).join('')}</div>`;
    if (!st.pmFilter) st.pmFilter = 'late';
    const P2 = M.pmToDate(st.entries, today()), pc = v => v === null ? '—' : nf(v) + ' %';
    return secBlock('shift', extra, loginForm) + `<section class="card"><h3>${esc(t('pmToDateTitle'))} (${P2.planned})</h3>
        <div class="grid2"><div><b style="font-size:1.4em;color:${P2.overdue ? 'var(--rej,#b00020)' : 'inherit'}">${esc(pc(P2.overduePct))}</b><br><span class="mt-sub">${esc(t('pmOverduePct'))}</span></div>
        <div><b style="font-size:1.4em">${esc(pc(P2.donePct))}</b><br><span class="mt-sub">${esc(t('pmDonePct'))}</span></div></div>
        <details><summary>${esc(t('pmShowList'))}</summary>${pmListCard(CAT, week())}</details></section>`;
  }
  // ----- rolos: reestriagem e troca -----
  function vRolls2() {
    const RF = M.rollFlow(st.entries), CF = M.changeFlow(st.entries), f = st.form, PS = C.passages() || [];
    const pickF = (list, key, lab) => fo => list.map(x => `<label class="mt-chk"><input type="checkbox" data-mact="secpick" data-v="${key}" data-uid="${esc(x.uid)}" ${fo[key].indexOf(x.uid) >= 0 ? 'checked' : ''}> ${esc(lab(x))}</label>`).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`;
    const itemsRO = li => (li.items || []).length ? `<div>${esc(li.items.map(x => x.label).join(' | '))}</div>` : `<p class="mt-sub">${esc(t('noItems'))}</p>`;
    const form = (kind, inner, act) => f && f.kind === kind ? `<div class="mt-box">${inner}${byF(f)}${saveBtns(act)}</div>` : '';
    const rowBtn = (act, uid, lab) => st.form ? '' : `<button type="button" class="btn small" data-mact="${act}" data-uid="${esc(uid)}">${esc(lab)}</button>`;
    const fl = `<datalist id="mtSpecs">${Array.from(new Set(PS.map(p => p.fluteSpec).filter(Boolean))).map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
    const flute = secBlock('flute', itemsRO, pickF(RF.awaiting.filter(a => a.state !== 'discard'), 'rolls', a => a.rollId + (a.spec ? ' · ' + a.spec : ''))) +
      `<section class="card"><h3>${esc(t('rfAwait'))}</h3>
        <table class="mt-t"><tr><td><b>${esc(t('passage'))}</b></td><td><b>${esc(t('rollId'))}</b></td><td><b>${esc(t('spec'))}</b></td><td><b>${esc(t('diameter'))}</b></td><td><b>${esc(t('rollState'))}</b></td><td></td></tr>
        ${RF.awaiting.map(a => `<tr><td>${esc(a.passage || '—')}</td><td>${esc(a.rollId)}${a.redo ? ' ↻' : ''}</td><td>${esc(a.spec || '—')}</td><td>${a.diameter !== null && a.diameter !== undefined && a.diameter !== '' ? esc(nf(a.diameter)) : '—'}</td><td>${esc(t('rs_' + a.state))}</td>
          <td>${a.state !== 'discard' ? rowBtn('rfstart', a.uid, t('rfStart')) : ''}</td></tr>${f && f.kind === 'rollFlute' && f.awaitUid === a.uid ? `<tr><td colspan="6">${form('rollFlute', fld(t('startedAt'), inp('startTime', f.startTime, 'type="time"'), 1), 'saverfstart')}</td></tr>` : ''}`).join('')}</table>
        ${form('rollAwait', `${fld(t('passage'), `<select data-mf="passage"><option value="">—</option>${PS.map(p => opt(p.lineId + ' ' + p.name, f && f.passage, p.lineId + ' · ' + pmName(p.name))).join('')}</select>`, 1)}<div class="grid2">${fld(t('rollId'), inp('rollId', f && f.rollId), 1)}${fld(t('diameter'), inp('diameter', f && f.diameter, 'inputmode="decimal"'))}
          ${fld(t('rollState'), `<select data-mf="state">${M.ROLL_STATE.map(x => opt(x, f && f.state, t('rs_' + x))).join('')}</select>`, 1)}</div>${fld(t('spec'), inp('spec', f && f.spec, 'list="mtSpecs"'))}${fl}${fld(t('comments'), area('note', f && f.note))}`, 'saverfawait')}
        ${st.form ? '' : `<button type="button" class="btn primary" data-mact="new" data-v="rollAwait">＋ ${esc(t('rfAdd'))}</button>`}</section>
      <section class="card"><h3>${esc(t('rfFluting'))}</h3><table class="mt-t"><tr><td><b>${esc(t('rollId'))}</b></td><td><b>${esc(t('startedAt'))}</b></td><td></td></tr>
        ${RF.fluting.map(x => `<tr><td>${esc(x.roll.rollId)}</td><td>${esc(ddmm(x.prodDay))} ${esc(hhmm(x.startT || x.t))}</td><td>${rowBtn('rfend', x.uid, t('rfEnd'))}</td></tr>${f && f.kind === 'rollFluteEnd' && f.fluteUid === x.uid ? `<tr><td colspan="3">${form('rollFluteEnd', fld(t('finishedAt'), inp('endTime', f.endTime, 'type="time"'), 1), 'saverfend')}</td></tr>` : ''}`).join('') || `<tr><td colspan="3">—</td></tr>`}</table></section>
      <section class="card"><h3>${esc(t('rfTest'))}</h3><table class="mt-t"><tr><td><b>${esc(t('rollId'))}</b></td><td><b>${esc(t('startedAt'))}</b></td><td><b>${esc(t('finishedAt'))}</b></td><td></td></tr>
        ${RF.toTest.map(x => `<tr><td>${esc(x.roll.rollId)}</td><td>${esc(hhmm(x.startT || x.t))}</td><td>${x.endT ? esc(ddmm(new Date(x.endT).toISOString().slice(0, 10))) + ' ' + esc(hhmm(x.endT)) : '—'}</td><td>${rowBtn('rfcare', x.uid, t('rfTestBtn'))}</td></tr>
          ${f && f.kind === 'rollCare' && f.fluteUid === x.uid ? `<tr><td colspan="4">${form('rollCare', fld(t('careResult'), `<select data-mf="result"><option value="">—</option>${M.CARE_RESULTS.map(r => opt(r, f.result, t('cr_' + r))).join('')}</select>`, 1) + fld(t('comments'), area('note', f.note)), 'saverfcare')}</td></tr>` : ''}`).join('') || `<tr><td colspan="4">—</td></tr>`}</table>
        <h4>${esc(t('rfDone'))}</h4><table class="mt-t">${RF.done.slice(0, 10).map(x => `<tr><td>${esc(x.roll.rollId)}</td><td>${esc(t('cr_' + x.result))}</td><td>${esc(hhmm(x.careT))}</td></tr>`).join('') || '<tr><td>—</td></tr>'}</table></section>`;
    const change = secBlock('change', itemsRO, pickF(CF.planned, 'plans', p => p.passage)) +
      `<section class="card"><h3>${esc(t('rcPlanned'))}</h3><table class="mt-t"><tr><td><b>${esc(t('passage'))}</b></td><td><b>${esc(t('enteredOn'))}</b></td><td><b>${esc(t('comments'))}</b></td><td></td></tr>
        ${CF.planned.map(p => `<tr><td>${esc(p.passage)}</td><td>${esc(ddmm(p.date))}</td><td>${esc(p.note || '')}</td><td>${rowBtn('rcstart', p.uid, t('rcStart'))}</td></tr>
          ${f && f.kind === 'rcWork' && f.planUid === p.uid ? `<tr><td colspan="4">${form('rcWork', `<div class="grid2">${fld(t('people'), inp('people', f.people, 'inputmode="numeric"'), 1)}${fld(t('eta'), inp('eta', f.eta, 'type="time"'))}</div>${fld(t('comments'), area('note', f.note))}`, 'savercwork')}</td></tr>` : ''}`).join('') || `<tr><td colspan="4">—</td></tr>`}</table>
        ${form('rcPlan', fld(t('passage'), `<select data-mf="passage"><option value="">—</option>${PS.map(p => opt(p.lineId + ' ' + p.name, f && f.passage, p.lineId + ' · ' + pmName(p.name))).join('')}</select>`, 1) + fld(t('comments'), area('note', f && f.note)), 'savercplan')}
        ${st.form ? '' : `<button type="button" class="btn primary" data-mact="new" data-v="rcPlan">＋ ${esc(t('rcAdd'))}</button>`}</section>
      <section class="card"><h3>${esc(t('rcWorking'))}</h3><table class="mt-t"><tr><td><b>${esc(t('passage'))}</b></td><td><b>${esc(t('people'))}</b></td><td><b>${esc(t('eta'))}</b></td><td><b>${esc(t('comments'))}</b></td><td></td></tr>
        ${CF.working.map(w => `<tr><td>${esc(w.plan.passage)}</td><td>${esc(nf(w.people))}</td><td>${esc(w.eta || '—')}</td><td>${esc(w.note || '')}</td><td>${rowBtn('rcdone', w.uid, t('rcDoneBtn'))}</td></tr>
          ${f && f.kind === 'rcDone' && f.workUid === w.uid ? `<tr><td colspan="5">${form('rcDone', '', 'savercdone')}</td></tr>` : ''}`).join('') || `<tr><td colspan="5">—</td></tr>`}</table>
        <h4>${esc(t('rcResolved'))}</h4><table class="mt-t">${CF.resolved.slice(0, 10).map(w => `<tr><td>${esc(w.plan.passage)}</td><td>${esc(hhmm(w.doneT))}</td></tr>`).join('') || '<tr><td>—</td></tr>'}</table></section>`;
    const big = k => `<h2 style="margin:18px 4px 6px;font-weight:800">${esc(t(k))}</h2>`;
    const wrap = h => h.replace(/<table class="mt-t">/g, '<div style="overflow-x:auto"><table class="mt-t">').replace(/<\/table>/g, '</table></div>');   // tabelas largas deslizam
    return big('rfBig') + wrap(flute) + big('rcBig') + wrap(change) + `<section class="card"><details><summary>${esc(t('rollHoursOld'))}</summary>${vRolls()}</details></section>`;
  }
  async function saveRfAwait() { const f = st.form; if (errs(M.validateRollAwait(f).concat(String(f.passage || '').trim() ? [] : ['passage']))) return; await save({ kind: 'rollAwait', passage: f.passage, rollId: f.rollId.trim(), spec: String(f.spec || '').trim(), diameter: M.num(f.diameter), state: f.state, note: String(f.note || '').trim(), by: f.by }); }
  async function saveRfStart() { const f = st.form, s = sh(), a = M.rollFlow(st.entries).awaiting.find(x => x.uid === f.awaitUid); const startT = shiftMs(s.day, s.period, f.startTime); if (!a || startT === null) return errs(['startTime']); await save({ kind: 'rollFlute', awaitUid: a.uid, rollId: a.rollId, startT, by: f.by }); }
  async function saveRfEnd() { const f = st.form, s = sh(), endT = shiftMs(s.day, s.period, f.endTime); if (endT === null) return errs(['endTime']); await save({ kind: 'rollFluteEnd', fluteUid: f.fluteUid, endT, by: f.by }); }
  async function saveRfCare() { const f = st.form; if (M.CARE_RESULTS.indexOf(f.result) < 0) return errs(['careResult']); await save({ kind: 'rollCare', fluteUid: f.fluteUid, result: f.result, note: String(f.note || '').trim(), by: f.by }); }
  async function saveRcPlan() { const f = st.form; if (!String(f.passage || '').trim()) return errs(['passage']); await save({ kind: 'rcPlan', passage: f.passage, note: String(f.note || '').trim(), by: f.by }); }
  async function saveRcWork() { const f = st.form, n = M.num(f.people); if (n === null || isNaN(n) || n <= 0 || Math.round(n) !== n) return errs(['people']); await save({ kind: 'rcWork', planUid: f.planUid, people: n, eta: f.eta || '', note: String(f.note || '').trim(), by: f.by }); }
  async function saveRcDone() { await save({ kind: 'rcDone', workUid: st.form.workUid, by: st.form.by }); }

  // ----- paragens -----
  function vStops() {
    const sm = shiftSum(), f = st.form && st.form.kind === 'stop' ? st.form : null;
    let form = '';
    if (f) {
      // v2.8.3 / v0.12.0: tipo → código v3 → início e fim (duração calculada) → falha → acção (como na Prodn-Mgt)
      const cat = f.stopKind || '';
      const codes = cat ? M.codesForKind(cat, C.codes()) : [];
      const dur = M.minsBetween(f.startTime, f.endTime);
      form = `<div class="mt-box"><div class="grid2">
        ${fld(t('stopKind'), `<select data-mf="stopKind"><option value="">—</option>${M.STOP_KINDS.map(k => opt(k, f.stopKind, t('k_' + k))).join('')}</select>`, 1)}
        ${fld(t('code'), `<select data-mf="code" ${cat ? '' : 'disabled'}><option value="">—</option>${codes.map(c => opt(c.code, f.code, c.code + ' ' + c.name)).join('')}</select>`, 1)}
        ${fld(t('line'), lineSel(f.lineId))}${fld(t('equipment'), inp('equipment', f.equipment))}
        ${fld(t('startTime'), inp('startTime', f.startTime, 'type="time"'), 1)}${fld(t('endTime'), inp('endTime', f.endTime, 'type="time"'), 1)}</div>
        <div class="grid2">${fld(t('durationMin'), `<input data-durout readonly tabindex="-1" value="${esc(dur !== null ? String(dur) : '—')}">`)}</div>
        ${fld(t('description'), area('description', f.description), 1)}${fld(t('intervention'), area('action', f.action))}${fld(t('consUsed'), area('consumables', f.consumables))}${byF(f)}${saveBtns('savestop')}</div>`;
    }
    return `<section class="card">${C.kpiNote ? `` : ''}${f ? form : newBtn('stop', t('newStop'))}</section>
      <section class="card"><h3>${esc(t('t_stops'))} · ${sm.stopMin} min</h3>${sm.stops.map(r => `<div class="mt-item">
        <div><b>${esc(r.code || '')} ${esc((r.codeInfo && r.codeInfo.name) || '')}</b> <span class="mt-c">${esc(t('c_' + (M.CATEGORIES.indexOf(r.category) >= 0 ? r.category : 'Other')))}</span>${r.src === 'prod' ? ` <span class="mt-c">${esc(t('fromProd'))}</span>` : ''}
        · <b>${esc(nf(r.durationMin))} min</b>${r.lineId ? ' · ' + esc(lineName(r.lineId)) : ''}${r.equipment ? ' · ' + esc(r.equipment) : ''}</div>
        <div>${r.stopKind ? '<b>' + esc(t('k_' + r.stopKind)) + ':</b> ' : ''}${esc(r.description)}</div>${r.action ? `<div class="mt-sub">${esc(t('intervention'))}: ${esc(r.action)}</div>` : ''}${r.consumables ? `<div class="mt-sub">${esc(t('consUsed'))}: ${esc(r.consumables)}</div>` : ''}${meta(r)}<div>${voidBox(r.uid)}</div></div>`).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }
  async function saveStop() {
    const f = st.form;
    const e = M.validateStop(f, C.codes());
    const startT = f.startTime ? shiftMs(sh().day, sh().period, f.startTime) : null;
    if (f.startTime && startT === null) e.push('startTime');
    if (errs(e)) return;
    const c = M.findCode(f.code, C.codes()), dur = M.minsBetween(f.startTime, f.endTime);
    await save({ kind: 'stop', stopKind: f.stopKind, category: M.catOfCode(f.code), consumables: String(f.consumables || '').trim(), comments: String(f.comments || '').trim(), code: f.code, codeInfo: { code: c.code, name: c.name, tier3: c.tier3 || null, oee: c.oee || null, source: C.codesSource ? C.codesSource() : null },
      lineId: f.lineId || null, equipment: f.equipment.trim(), startT, endT: isNum(startT) ? startT + dur * 60000 : null, durationMin: dur,
      description: f.description.trim(), action: (f.action || '').trim(), by: f.by.trim() });
  }

  // ----- intervenções -----
  function vWork() {
    const sm = shiftSum(), f = st.form && st.form.kind === 'work' ? st.form : null;
    let form = '';
    if (f) {
      const pmOpen = M.pmState(st.entries, today()).filter(s => s.open);
      form = `<div class="mt-box"><div class="grid2">
        ${fld(t('workType'), `<select data-mf="workType"><option value="">—</option>${M.WORK_TYPES.map(w => opt(w, f.workType, t('w_' + w))).join('')}</select>`, 1)}
        ${fld(t('stopLink'), `<select data-mf="stopUid"><option value="">${esc(t('noLink'))}</option>${sm.stops.map(s => opt(s.uid, f.stopUid, (s.code || '') + ' · ' + nf(s.durationMin) + ' min · ' + s.description.slice(0, 30))).join('')}</select>`)}
        ${f.workType === 'preventive' ? fld(t('pmLink'), `<select data-mf="pmJobUid"><option value="">${esc(t('noLink'))}</option>${pmOpen.map(s => opt(s.uid, f.pmJobUid, s.job.equipment + ' — ' + s.job.task)).join('')}</select>`) : ''}
        ${fld(t('line'), lineSel(f.lineId))}${fld(t('equipment'), inp('equipment', f.equipment), 1)}
        ${fld(t('startTime'), inp('startTime', f.startTime, 'type="time"'))}${fld(t('endTime'), inp('endTime', f.endTime, 'type="time"'))}</div>
        ${fld(t('workDesc'), area('description', f.description), 1)}
        <div class="mt-f">${esc(t('parts'))}${f.parts.map((p, i) => `<div class="mt-part"><input data-mp="${i}|item" value="${esc(p.item)}" placeholder="${esc(t('item'))}" list="mtItems">
          <input data-mp="${i}|qty" value="${esc(p.qty)}" inputmode="decimal" placeholder="${esc(t('qty'))}">
          <select data-mp="${i}|unit">${M.UNITS.map(u => opt(u, p.unit, t('u_' + u))).join('')}</select></div>`).join('')}
          <button type="button" class="btn small" data-mact="addpart">${esc(t('addPart'))}</button></div>${itemList()}
        ${nameF('doneBy', f.doneBy, 'doneBy')}${byF(f)}${saveBtns('savework')}</div>`;
    }
    return `<section class="card">${f ? form : newBtn('work', t('newWork'))}</section>
      <section class="card"><h3>${esc(t('t_work'))}</h3>${sm.works.map(r => `<div class="mt-item">
        <div><b>${esc(r.equipment)}</b> <span class="mt-c">${esc(t('w_' + (M.WORK_TYPES.indexOf(r.workType) >= 0 ? r.workType : 'other')))}</span>
        ${isNum(r.durationMin) ? ' · <b>' + r.durationMin + ' min</b>' : ''}${r.lineId ? ' · ' + esc(lineName(r.lineId)) : ''}</div>
        <div>${esc(r.description)}</div>
        ${(r.parts || []).length ? `<div class="mt-sub">${esc(t('parts'))}: ${r.parts.map(p => esc(p.item) + ' ' + esc(nf(p.qty)) + ' ' + esc(t('u_' + p.unit))).join('; ')}</div>` : ''}
        <div class="mt-sub">${esc(t('doneBy'))}: ${esc(r.doneBy)}</div>${meta(r)}<div>${voidBox(r.uid)}</div></div>`).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }
  async function saveWork() {
    const f = st.form, s = sh();
    const startT = f.startTime ? shiftMs(s.day, s.period, f.startTime) : null;
    let endT = f.endTime ? shiftMs(s.day, s.period, f.endTime) : null;
    if (isNum(startT) && isNum(endT) && endT <= startT && endT + 86400000 - startT <= 12 * 3600000) endT += 86400000;   // passa a meia-noite
    const o = Object.assign({}, f, { startT, endT });
    if (errs(M.validateWork(o))) return;
    const parts = M.cleanParts(f.parts).map(p => ({ item: p.item.trim(), qty: M.num(p.qty), unit: p.unit }));
    await save({ kind: 'work', workType: f.workType, stopUid: f.stopUid || null, pmJobUid: f.workType === 'preventive' ? (f.pmJobUid || null) : null,
      lineId: f.lineId || null, equipment: f.equipment.trim(), description: f.description.trim(), parts, doneBy: f.doneBy.trim(),
      startT, endT, durationMin: isNum(startT) && isNum(endT) ? Math.round((endT - startT) / 60000) : null, by: f.by.trim() });
  }
  // Artigos já usados (material e consumíveis) para escolher sem escrever de novo
  function itemList() {
    const items = new Set();
    M.effective(st.entries).forEach(r => { if (r.kind === 'consumable') items.add(r.item); if (r.kind === 'work') (r.parts || []).forEach(p => items.add(p.item)); });
    return `<datalist id="mtItems">${Array.from(items).sort().map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  }

  // ----- preventiva -----
  const PM_CLS = { planned: '', in_progress: 'mt-warn', done: 'mt-ok', postponed: 'mt-warn', cancelled: '' };
  function vPm() {
    const w = week(), W = M.pmWeek(st.entries, w, today()), f = st.form;
    const r = M.weekRange(w);
    let form = '';
    const CAT = C.pmTasks ? M.pmCatalog(C.pmTasks(), st.entries, today(), f && f.kind === 'pmJob' && M.validWeek(f.week) ? f.week : w) : [];
    const pickSel = () => { if (!CAT.length) return ''; const groups = Array.from(new Set(CAT.map(c => c.task.group)));
      return fld(t('pmPick'), `<select data-mf="taskId"><option value="">${esc(t('pmFree'))}</option>${groups.map(g => `<optgroup label="${esc(pmName(g))}">${CAT.filter(c => c.task.group === g).map(c =>
        `<option value="${esc(c.id)}" ${f.taskId === c.id ? 'selected' : ''} ${c.pickable ? '' : 'disabled'}>${esc(c.task.code + ' ' + pmName(c.task.asset) + ' — ' + t('fq_' + c.task.freq) + ' · ' + t('ps_' + c.status) + (c.nextDue ? ' · ' + t('nextDue') + ' ' + ddmm(c.nextDue) : ''))}</option>`).join('')}</optgroup>`).join('')}</select>`); };
    if (f && f.kind === 'pmJob') form = `<div class="mt-box">${pickSel()}<div class="grid2">${fld(t('week'), inp('week', f.week), 1)}${fld(t('dueDate'), inp('dueDate', f.dueDate, 'type="date"'), 1)}
        ${fld(t('line'), lineSel(f.lineId))}${fld(t('equipment'), inp('equipment', f.equipment), 1)}</div>
        ${fld(t('task'), area('task', f.task), 1)}<div class="grid2">${nameF('responsible', f.responsible, 'responsible')}${byF(f)}</div>${saveBtns('savepm')}</div>`;
    const job = s => {
      const up = f && f.kind === 'pmUpdate' && f.jobUid === s.uid;
      return `<div class="mt-item ${s.overdue ? 'mt-late' : ''}"><div><b>${esc(pmName(s.job.equipment))}</b> — ${esc(pmName(s.job.task))}
          <span class="mt-c ${PM_CLS[s.status] || ''}">${esc(t('s_' + s.status))}${s.status === 'in_progress' ? ' ' + s.progress + ' %' : ''}</span>
          ${s.overdue ? `<span class="mt-c mt-bad">${esc(t('overdue'))} · ${esc(t('daysLate', { n: s.daysLate }))}</span>` : ''}</div>
        <div class="mt-sub">${esc(t('week'))} ${esc(s.week)} · ${esc(t('due'))} ${esc(ddmm(s.due))}${s.job.lineId ? ' · ' + esc(lineName(s.job.lineId)) : ''} · ${esc(t('responsible'))}: ${esc(s.job.responsible)}${s.doneBy ? ' · ' + esc(t('doneBy')) + ': ' + esc(s.doneBy) : ''}</div>
        ${s.updates.length ? `<div class="mt-sub">${s.updates.map(u => esc(ddmm(u.prodDay)) + ' ' + esc(t('s_' + u.status)) + (u.status === 'in_progress' ? ' ' + esc(nf(u.progressPct)) + ' %' : '') + (u.newDue ? ' → ' + esc(ddmm(u.newDue)) : '') + (u.note ? ': ' + esc(u.note) : '')).join(' · ')}</div>` : ''}
        ${up ? `<div class="mt-box"><div class="grid2">${fld(t('status'), `<select data-mf="status"><option value="">—</option>${M.PM_UPDATES.map(x => opt(x, f.status, t('s_' + x))).join('')}</select>`, 1)}
            ${f.status === 'in_progress' ? fld(t('progressPct'), inp('progressPct', f.progressPct, 'inputmode="decimal"'), 1) : ''}
            ${f.status === 'postponed' ? fld(t('newDue'), inp('newDue', f.newDue, 'type="date"'), 1) : ''}
            ${f.status === 'done' ? nameF('doneBy', f.doneBy, 'doneBy') : ''}</div>
            ${fld(t('note'), area('note', f.note), f.status === 'postponed' || f.status === 'cancelled')}${byF(f)}${saveBtns('savepmup')}</div>`
          : (s.open && !f ? `<button type="button" class="btn small" data-mact="pmup" data-uid="${esc(s.uid)}">${esc(t('update'))}</button>` : '')}
        ${up ? '' : voidBox(s.uid)}</div>`;
    };
    return `<section class="card"><div class="row">${fld(t('week'), `<input id="mWeek" value="${esc(w)}" size="9">`)}
        <button type="button" class="btn small" data-mact="wk" data-v="-1">◀</button><button type="button" class="btn small" data-mact="wk" data-v="1">▶</button></div>
      <p class="mt-sub">${r ? esc(ddmm(r[0])) + ' – ' + esc(ddmm(r[1])) : ''}</p>
      <div class="mt-kpi"><div><b>${W.planned}</b><span>${esc(t('planned'))}</span></div><div><b>${W.done}</b><span>${esc(t('done'))}</span></div>
        <div><b>${W.compliancePct === null ? '—' : esc(nf(W.compliancePct)) + ' %'}</b><span>${esc(t('compliance'))}</span></div>
        <div class="${W.overdue ? 'mt-bad' : ''}"><b>${W.overdue}</b><span>${esc(t('overdueN'))}</span></div></div>
      ${W.carried ? `<p class="mt-sub">${W.carried} ${esc(t('carried'))}</p>` : ''}
      ${f && f.kind === 'pmJob' ? form : newBtn('pmJob', t('newPm'))}</section>
      <section class="card">${W.list.map(job).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>${pmListCard(CAT, w)}`;
  }
  // Lista de preventiva da app para a semana escolhida: em atraso, para planear, ou todas; "Planear" abre o formulário já preenchido
  const PS_CLS = { overdue: 'mt-bad', due: 'mt-warn', never: 'mt-bad', planned: 'mt-ok', ok: 'mt-ok' };   // v2.6.0: sem registo = em atraso
  function pmListCard(CAT, w) {
    if (!CAT.length) return '';
    const fl = st.pmFilter || 'due';
    const show = CAT.filter(c => fl === 'all' ? true : fl === 'late' ? c.overdue : c.pickable);
    const n = k => k === 'late' ? CAT.filter(c => c.overdue).length : k === 'due' ? CAT.filter(c => c.pickable).length : CAT.length;
    let prev = null;
    const f = st.form && st.form.kind === 'pmDone' ? st.form : null, many = !!(f && f.many), one = !!(f && !f.many);
    const doneForm = () => `<div class="mt-box"><div class="grid2">${fld(t('doneOn'), inp('doneOn', f.doneOn, 'type="date"'), 1)}${nameF('doneBy', f.doneBy, 'doneBy')}</div>
        ${fld(t('note'), area('note', f.note))}${byF(f)}${saveBtns('savepmdone')}</div>`;
    const rows = show.map(c => {
      const g = c.task.group !== prev ? `<h4 class="mt-grp">${esc(pmName(c.task.group))}</h4>` : '';
      prev = c.task.group;
      return `${g}<div class="mt-item ${c.overdue ? 'mt-late' : ''}"><div><b>${esc(c.task.code)}</b> ${esc(pmName(c.task.asset))} — ${esc(pmName(c.task.task))} · ${esc(t('fq_' + c.task.freq))}
          <span class="mt-c ${PS_CLS[c.status] || ''}">${esc(t('ps_' + c.status))}</span>${c.overdue && c.status !== 'overdue' ? `<span class="mt-c mt-bad">${esc(t('ps_overdue'))}</span>` : ''}</div>
        <div class="mt-sub">${c.lastDone ? esc(t('lastDone')) + ' ' + esc(ddmm(c.lastDone)) + ' · ' + esc(t('nextDue')) + ' ' + esc(ddmm(c.nextDue)) + (c.overdue ? ' · ' + esc(t('daysLate', { n: c.daysLate })) : '') : esc(t('ps_never'))}</div>
        ${many ? `<label class="mt-f"><span><input type="checkbox" data-mact="pmtick" data-uid="${esc(c.id)}" ${f.taskIds.indexOf(c.id) >= 0 ? 'checked' : ''}> ${esc(t('pmDoneSel'))}</span></label>` : ''}
        ${one && f.taskIds[0] === c.id ? doneForm() : ''}
        ${!st.form ? `<div class="row">${c.pickable ? `<button type="button" class="btn small primary" data-mact="pmplan" data-uid="${esc(c.id)}">${esc(t('plan'))} ${esc(w)}</button>` : ''}`
          + `<button type="button" class="btn small" data-mact="pmdone" data-uid="${esc(c.id)}">✓ ${esc(t('pmDone'))}</button></div>` : ''}</div>`;
    }).join('');
    return `<section class="card"><h3>${esc(t('pmList'))} · ${esc(w)}</h3>
      <div class="mt-tabs">${['late', 'due', 'all'].map(k => `<button type="button" class="btn small ${fl === k ? 'primary' : ''}" data-mact="pmfilter" data-v="${k}">${esc(t('f_' + k))} (${n(k)})</button>`).join('')}</div>
      ${!st.form && show.length ? `<button type="button" class="btn small" data-mact="pmdonemany">✓ ${esc(t('pmDoneMany'))}</button>` : ''}
      ${many ? `<div class="row"><button type="button" class="btn small" data-mact="pmtickall">${esc(t('selAll'))} (${show.length})</button><b>${f.taskIds.length}</b></div>` + doneForm() : ''}
      ${rows || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }
  async function savePm() {
    const f = st.form;
    const CAT = C.pmTasks && f.taskId ? M.pmCatalog(C.pmTasks(), st.entries, today(), M.validWeek(f.week) ? f.week : week()) : [];
    if (errs(M.validatePmJob(f, CAT))) return;
    const tk = f.taskId ? CAT.find(c => c.id === f.taskId).task : null;
    await save({ kind: 'pmJob', week: f.week, dueDate: f.dueDate, lineId: f.lineId || null, equipment: f.equipment.trim(), task: f.task.trim(),
      taskId: tk ? tk.id : null, taskFreq: tk ? tk.freq : null, responsible: f.responsible.trim(), by: f.by.trim() });
    st.week = f.week;
  }
  // v2.12.0 / v0.16.0: tarefas da lista registadas como feitas (uma ou várias)
  const newUid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'pm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  async function savePmDone() {
    const f = st.form, d = today();
    if (errs(M.validatePmDone(f, d))) return;
    const cat = M.pmCatalog(C.pmTasks(), st.entries, d, week());
    const recs = M.pmDoneRecords(f, cat, newUid, tk => ({ equipment: tk.code + ' ' + pmName(tk.asset), task: pmName(tk.task) + ' — ' + t('fq_' + tk.freq) }));
    const s = sh(), now = Date.now();
    try { for (const r of recs) await C.add(Object.assign({ prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: d, time: hhmm(now) }, r)); }
    catch (e) { C.toast(t('saveFailed')); await reload(); C.render(); return; }
    if (f.by) C.setOperator(f.by.trim());
    st.form = null; await reload(); C.toast(t('pmDoneN', { n: f.taskIds.length })); C.render();
  }
  async function savePmUp() {
    const f = st.form, s = M.pmState(st.entries, today()).find(x => x.uid === f.jobUid);
    if (errs(M.validatePmUpdate(f, s && s.open ? s.job : null))) return;
    const sn = nowShift();
    st.sh = Object.assign({}, sn);   // o progresso é do turno em que é registado
    await save({ kind: 'pmUpdate', jobUid: f.jobUid, status: f.status, progressPct: f.status === 'in_progress' ? M.num(f.progressPct) : null,
      newDue: f.status === 'postponed' ? f.newDue : null, doneBy: f.status === 'done' ? f.doneBy.trim() : null, note: f.note.trim(), by: f.by.trim() });
  }

  // ----- rolos (só Prodn-Mgt) -----
  // Um registo por par de rolos. Horas desde a última troca (ou 01-08-2026) contra as horas ideais da passagem;
  // inspecção semanal só depois das horas ideais (ou enquanto a última disser 'para reestriar'/'crítico'). Escovas: aviso se críticas/em falta.
  const COND_CLS = { good: 'mt-ok', due: 'mt-warn', critical: 'mt-bad' };
  const BRUSH_CLS = { good: 'mt-ok', worn: 'mt-warn', critical: 'mt-bad', missing: 'mt-bad' };
  const attention = r => r.status !== 'ok' || r.brushAlert;
  function hoursLine(H) {
    if (!H) return `<p class="mt-sub mt-amb">${esc(t('hoursNone'))}</p>`;
    const L = (H.lines || {})[st.rollLine] || {};
    return `<p class="mt-sub">${esc(t('hoursUntil', { d: ddmm(H.lastDay) }))}${(L.missing || []).length ? '<br>' + esc(t('hoursMissing', { l: L.missing.map(ddmm).join(', ') })) : ''}</p>`;
  }
  function rollForm(r) {
    const f = st.form;
    if (!f || f.passageId !== r.id) return '';
    if (f.kind === 'rollCheck') return `<div class="mt-box">${fld(t('condition'), `<select data-mf="condition"><option value="">—</option>${M.ROLL_COND.map(c => opt(c, f.condition, t('r_' + c))).join('')}</select>`, 1)}
        ${fld(t('note'), area('note', f.note), f.condition && f.condition !== 'good')}${byF(f)}${saveBtns('saverchk')}</div>`;
    if (f.kind === 'brushCheck') return `<div class="mt-box">${fld(t('brushes'), `<select data-mf="state"><option value="">—</option>${M.BRUSH_STATES.map(c => opt(c, f.state, t('b_' + c))).join('')}</select>`, 1)}
        ${fld(t('note'), area('note', f.note), f.state === 'critical' || f.state === 'missing')}${byF(f)}${saveBtns('savebrush')}</div>`;
    if (f.kind === 'rollMeasure') return `<div class="mt-box"><div class="grid2">${fld(t('diaFast'), inp('diaFast', f.diaFast, 'inputmode="decimal"'))}${fld(t('diaSlow'), inp('diaSlow', f.diaSlow, 'inputmode="decimal"'))}
        ${fld(t('date'), inp('date', f.date, 'type="date"'), 1)}</div>${fld(t('note'), area('note', f.note))}${byF(f)}${saveBtns('savemeas')}</div>`;
    if (f.kind === 'rollChange') return `<div class="mt-box"><div class="grid2">${fld(t('date'), inp('date', f.date, 'type="date"'), 1)}
        ${fld(t('reason'), `<select data-mf="reason"><option value="">—</option>${M.ROLL_REASONS.map(c => opt(c, f.reason, t('rr_' + c))).join('')}</select>`, 1)}
        ${fld(t('newFast'), inp('newFast', f.newFast))}${fld(t('newSlow'), inp('newSlow', f.newSlow))}
        ${fld(t('diaFast'), inp('diaFast', f.diaFast, 'inputmode="decimal"'))}${fld(t('diaSlow'), inp('diaSlow', f.diaSlow, 'inputmode="decimal"'))}</div>
        <label class="mt-chk"><input type="checkbox" data-mf="refluted" ${f.refluted ? 'checked' : ''}> ${esc(t('refluted'))}</label>
        ${fld(t('note'), area('note', f.note))}${nameF('doneBy', f.doneBy, 'doneBy')}${byF(f)}${saveBtns('saverchg')}</div>`;
    return '';
  }
  function vRolls() {
    const P = C.passages() || [];
    if (!P.length) return `<section class="card"><h3>${esc(t('t_rolls'))}</h3><p>${esc(t('rollsMissing'))}</p></section>`;
    const lines = Array.from(new Set(P.map(p => p.lineId)));
    if (lines.indexOf(st.rollLine) < 0) st.rollLine = lines[0];
    const ctx = rollCtx(), all = M.rollState(P, st.entries, today(), ctx), R = all.filter(r => r.lineId === st.rollLine);
    const attN = id => all.filter(r => r.lineId === id && attention(r)).length;
    const show = st.rollFilter === 'all' ? R : R.filter(attention);
    let prev = null;
    const rows = show.map(r => {
      const grp = r.passage.passage !== prev ? `<h4 class="mt-grp">${esc(r.passage.passage)} · ${esc(t('hours'))} ${esc(nf(r.limit))} h</h4>` : '';
      prev = r.passage.passage;
      const pct = r.pct === null ? '' : ` (${esc(nf(r.pct))} %)`;
      return `${grp}<div class="mt-item ${r.status === 'critical' || r.brushAlert ? 'mt-late' : ''}">
        <div><b>${esc(pmName(r.passage.name))}</b>${r.machine ? ' · ' + esc(t('machine')) + ' ' + esc(r.machine) : ''}
          <span class="mt-c ${r.over ? 'mt-warn' : ''}">${r.hours === null ? '— h' : esc(nf(r.hours)) + ' / ' + esc(nf(r.limit)) + ' h' + pct}</span>
          ${r.condition ? `<span class="mt-c ${COND_CLS[r.condition] || ''}">${esc(t('r_' + r.condition))}</span>` : ''}
          ${r.status === 'inspect' ? `<span class="mt-c mt-warn">${esc(t('inspectNow'))}</span>` : (r.checkedThisWeek ? `<span class="mt-c mt-ok">${esc(t('inspected'))} ${esc(M.weekOf(today()))}</span>` : '')}
          <span class="mt-c ${BRUSH_CLS[r.brush] || ''}">${esc(t('brushes'))}: ${esc(r.brush ? t('b_' + r.brush) : t('brushNone'))}</span></div>
        ${r.inspection && r.inspection.note ? `<div class="mt-sub">${esc(r.inspection.note)}</div>` : ''}${r.brushAlert && r.brushNote ? `<div class="mt-sub">${esc(t('brushes'))}: ${esc(r.brushNote)}</div>` : ''}
        <div class="mt-sub">${esc(t('lastChange'))} ${esc(ddmm(r.startDay))}${r.missingDays.length ? ' · ' + esc(t('missingDaysN', { n: r.missingDays.length })) : ''}
          · ${esc(t('rollIds'))}: ${esc(t('fast'))} ${esc(r.rollIds.fast || '—')}, ${esc(t('slow'))} ${esc(r.rollIds.slow || '—')}
          · Ø ${esc(t('fast'))} ${r.diaFast === null ? '—' : esc(nf(r.diaFast))}, ${esc(t('slow'))} ${r.diaSlow === null ? '—' : esc(nf(r.diaSlow))} mm${r.measuredOn ? ' (' + esc(ddmm(r.measuredOn)) + ')' : ''}</div>
        <div class="mt-sub">${esc(t('register'))}: ${r.changes} ${esc(t('trocas'))} · ${esc(t('refluted'))} ${r.refluted}${r.avgHoursBetween === null ? '' : ' · ' + esc(t('avgHours')) + ' ' + esc(nf(r.avgHoursBetween)) + ' h'}
          ${r.register.length ? ' · ' + r.register.map(x => esc(ddmm(x.date)) + (x.hours === null ? '' : ' (' + esc(nf(x.hours)) + ' h' + (x.missingDays ? '+' : '') + ')')).join(', ') : ''}</div>
        <div class="mt-sub">${esc(t('fluteSpec'))}: ${esc(pmName(r.fluteSpec))}</div>
        ${rollForm(r)}
        ${st.form ? '' : `<div class="row">${r.needsInspection ? `<button type="button" class="btn small primary" data-mact="rchk" data-uid="${esc(r.id)}">${esc(t('check'))}</button>` : ''}
          <button type="button" class="btn small" data-mact="rbrush" data-uid="${esc(r.id)}">${esc(t('brushes'))}</button>
          <button type="button" class="btn small" data-mact="rmeas" data-uid="${esc(r.id)}">${esc(t('measure'))}</button>
          <button type="button" class="btn small" data-mact="rchg" data-uid="${esc(r.id)}">${esc(t('change'))}</button></div>`}</div>`;
    });
    return `<section class="card"><h3>${esc(t('t_rolls'))} · ${esc(t('week'))} ${esc(M.weekOf(today()))}</h3>
      <div class="mt-tabs">${lines.map(id => `<button type="button" class="btn small ${st.rollLine === id ? 'primary' : ''}" data-mact="rline" data-v="${esc(id)}">${esc(lineName(id))}${attN(id) ? ' ⚠' + attN(id) : ''}</button>`).join('')}</div>
      ${hoursLine(ctx.hours)}
      <div class="mt-tabs"><button type="button" class="btn small ${st.rollFilter !== 'all' ? 'primary' : ''}" data-mact="rfilter" data-v="att">${esc(t('fAttention'))} (${R.filter(attention).length})</button>
        <button type="button" class="btn small ${st.rollFilter === 'all' ? 'primary' : ''}" data-mact="rfilter" data-v="all">${esc(t('fAll'))} (${R.length})</button>
        ${C.rollHoursRefresh ? `<button type="button" class="btn small" data-mact="rhours">${esc(t('reload'))}</button>` : ''}
        <button type="button" class="btn small" data-mact="tab" data-v="rollset">${esc(t('rollSet'))}</button></div>
      ${rows.join('') || `<p class="mt-sub">${esc(t('noAttention'))}</p>`}</section>`;
  }
  const passOf = id => M.passageOf(id, C.passages()) || {};
  const rollBase = f => { const p = passOf(f.passageId); st.sh = nowShift(); return { passageId: f.passageId, lineId: p.lineId || null, passageName: p.name || null }; };
  async function saveRollCheck() {
    const f = st.form;
    if (errs(M.validateRollCheck(f, C.passages()))) return;
    await save(Object.assign({ kind: 'rollCheck' }, rollBase(f), { week: f.week, condition: f.condition, note: f.note.trim(), by: f.by.trim() }));
  }
  async function saveBrush() {
    const f = st.form;
    if (errs(M.validateBrushCheck(f, C.passages()))) return;
    await save(Object.assign({ kind: 'brushCheck' }, rollBase(f), { state: f.state, note: f.note.trim(), by: f.by.trim() }));
  }
  async function saveMeasure() {
    const f = st.form;
    const e = M.validateRollMeasure(f, C.passages());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date || '')) e.push('date');
    if (errs(e)) return;
    await save(Object.assign({ kind: 'rollMeasure' }, rollBase(f), { date: f.date, diaFast: M.num(f.diaFast), diaSlow: M.num(f.diaSlow), note: f.note.trim(), by: f.by.trim() }));
  }
  async function saveRollChange() {
    const f = st.form;
    if (errs(M.validateRollChange(f, C.passages()))) return;
    await save(Object.assign({ kind: 'rollChange' }, rollBase(f), { date: f.date, reason: f.reason, refluted: !!f.refluted,
      newFast: f.newFast.trim(), newSlow: f.newSlow.trim(), diaFast: M.num(f.diaFast), diaSlow: M.num(f.diaSlow), note: f.note.trim(), doneBy: f.doneBy.trim(), by: f.by.trim() }));
  }

  // ----- Definições dos rolos (horas ideais por passagem; IDs dos rolos por par) — PIN de supervisor -----
  function vRollSet() {
    const D = C.rollDefaults ? C.rollDefaults() : {}, lim = rollCtx().limits, f = st.form && st.form.kind === 'rollConfig' ? st.form : null;
    const groups = Object.keys(D);
    const P = (C.passages() || []).filter(p => p.lineId === (st.rollLine || 'C'));
    const pinBox = () => `<div class="grid2">${fld(t('changeReason'), inp('reason', f.reason), 1)}${fld(t('pin'), `<input type="password" maxlength="4" data-mf="pin" value="${esc(f.pin)}">`, 1)}</div>${C.who ? '' : fld(t('by'), inp('by', f.by), 1)}`;
    const hoursRows = groups.map(g => `<tr><td>${esc(g === 'R' ? t('allR') : g)}</td><td class="mt-n">${esc(nf(lim[g]))} h</td><td class="mt-sub">${lim[g] !== D[g] ? esc(nf(D[g])) + ' h' : ''}</td></tr>`).join('');
    const hoursForm = f && f.scope === 'hours' ? `<div class="mt-box"><div class="grid2">${fld(t('group'), `<select data-mf="group">${groups.map(g => opt(g, f.group, g === 'R' ? t('allR') : g)).join('')}</select>`, 1)}
        ${fld(t('hours'), inp('hours', f.hours, 'inputmode="numeric"'), 1)}</div>${pinBox()}${saveBtns('saverset')}</div>` : '';
    const idRows = P.map(p => {
      const ids = M.rollIdsOf(p.id, st.entries);
      const edit = f && f.scope === 'rollIds' && f.passageId === p.id;
      return `<div class="mt-item"><b>${esc(pmName(p.name))}</b> · ${esc(t('fast'))} ${esc(ids.fast || '—')} · ${esc(t('slow'))} ${esc(ids.slow || '—')}
        ${edit ? `<div class="mt-box"><div class="grid2">${fld(t('rollId') + ' — ' + t('fast'), inp('rollFast', f.rollFast))}${fld(t('rollId') + ' — ' + t('slow'), inp('rollSlow', f.rollSlow))}</div>${pinBox()}${saveBtns('saverset')}</div>`
          : (f ? '' : ` <button type="button" class="btn small" data-mact="rsetids" data-uid="${esc(p.id)}">${esc(t('editIds'))}</button>`)}</div>`;
    }).join('');
    const lines = Array.from(new Set((C.passages() || []).map(p => p.lineId)));
    return `<section class="card"><h3>${esc(t('rollSet'))}</h3>
        <table class="mt-t"><tr><th>${esc(t('group'))}</th><th>${esc(t('hours'))}</th><th></th></tr>${hoursRows}</table>
        ${hoursForm || (f ? '' : `<button type="button" class="btn small" data-mact="rsethours">${esc(t('saveHours'))}…</button>`)}</section>
      <section class="card"><h3>${esc(t('rollIds'))}</h3>
        <div class="mt-tabs">${lines.map(id => `<button type="button" class="btn small ${(st.rollLine || 'C') === id ? 'primary' : ''}" data-mact="rline" data-v="${esc(id)}">${esc(lineName(id))}</button>`).join('')}</div>${idRows}</section>`;
  }
  async function saveRollSet() {
    const f = st.form;
    const groups = Object.keys(C.rollDefaults ? C.rollDefaults() : {});
    if (errs(M.validateRollConfig(f, C.passages(), groups))) return;
    if (!C.checkPin) return C.toast(t('pinWrong'));
    const r = await C.checkPin(f.pin);
    if (!r || !r.ok) { f.pin = ''; return C.toast(C.pinMsg ? C.pinMsg(r || {}) : t('pinWrong')); }
    const rec = f.scope === 'hours' ? { kind: 'rollConfig', scope: 'hours', group: f.group, hours: M.num(f.hours), previous: rollCtx().limits[f.group] }
      : Object.assign({ kind: 'rollConfig', scope: 'rollIds' }, rollBase(f), { rollFast: f.rollFast.trim(), rollSlow: f.rollSlow.trim() });
    st.sh = nowShift();
    await save(Object.assign(rec, { reason: f.reason.trim(), by: f.by.trim() }));
  }

  // ----- notas: informação adicional, observações e requisitos -----
  function vNotes() {
    const f = st.form && st.form.kind === 'note' ? st.form : null, day = M.shiftSummary(st.entries, sh().day);
    const item = r => `<div class="mt-item"><div><span class="mt-c">${esc(t('n_' + (M.NOTE_TOPICS.indexOf(r.topic) >= 0 ? r.topic : 'other')))}</span>
        ${r.lineId ? esc(lineName(r.lineId)) : ''}${r.equipment ? ' · ' + esc(r.equipment) : ''} <small class="mt-sub">${esc(t('p_' + (r.period === 'N' ? 'N' : 'D')))}</small></div>
      <div>${esc(r.text)}</div>${meta(r)}<div>${voidBox(r.uid)}</div></div>`;
    return `<section class="card">${f ? `<div class="mt-box"><div class="grid2">
        ${fld(t('topic'), `<select data-mf="topic"><option value="">—</option>${M.NOTE_TOPICS.map(x => opt(x, f.topic, t('n_' + x))).join('')}</select>`, 1)}
        ${fld(t('line'), lineSel(f.lineId))}</div>${fld(t('equipment'), inp('equipment', f.equipment))}${fld(t('text'), area('text', f.text), 1)}
        ${byF(f)}${saveBtns('savenote')}</div>` : newBtn('note', t('newNote'))}</section>
      <section class="card"><h3>${esc(t('dayNotes'))} ${esc(ddmm(sh().day))}</h3>${day.notes.map(item).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }
  async function saveNote() {
    const f = st.form;
    if (errs(M.validateNote(f))) return;
    await save({ kind: 'note', topic: f.topic, lineId: f.lineId || null, equipment: f.equipment.trim(), text: f.text.trim(), by: f.by.trim() });
  }

  // ----- consumíveis -----
  // v2.24.0 (Zhax, 26-11-2026): inventário (entradas e saídas mudam o stock; % do necessário) e encomendas (nome, descrição, quantidade, n.º Glose, comentário)
  function vInventory() {
    const I = M.consStock(st.entries), f = st.form, fm = f && f.kind === 'stockMove' ? f : null, fo = f && f.kind === 'consOrder' ? f : null, O = M.orders(st.entries);
    const pc = v => v === null ? '—' : nf(v) + ' %', col = v => v === null ? '' : v < 50 ? 'color:var(--rej,#b00020)' : v < 100 ? 'color:#b26a00' : 'color:var(--ok,#1b7f3b)';
    const inv = I.length ? `<div style="overflow-x:auto"><table class="mt-t"><tr><td><b>${esc(t('item'))}</b></td><td><b>${esc(t('inStock'))}</b></td><td><b>${esc(t('required'))}</b></td><td><b>${esc(t('heldPct'))}</b></td><td></td></tr>
      ${I.map(x => `<tr><td>${esc(x.item.name)}${x.item.dims ? ' <span class="mt-sub">' + esc(x.item.dims) + '</span>' : ''}</td><td class="mt-n">${esc(nf(x.stock))} ${esc(t('u_' + x.item.unit))}${x.used ? `<div class="mt-sub">−${esc(nf(x.used))} ${esc(t('usedQty'))}</div>` : ''}</td><td class="mt-n">${x.required === null ? '—' : esc(nf(x.required))}</td>
        <td><b style="${col(x.pct)}">${esc(pc(x.pct))}</b></td><td>${st.form ? '' : `<button type="button" class="btn small" data-mact="new" data-v="stockMove" data-uid="${esc(x.itemId)}">± </button>`}</td></tr>
        ${fm && fm.itemId === x.itemId ? `<tr><td colspan="5"><div class="mt-box"><div class="grid2">${fld(t('moveQty'), `<select data-mf="dir"><option value="+" ${fm.dir === '+' ? 'selected' : ''}>${esc(t('addQty'))}</option><option value="-" ${fm.dir === '-' ? 'selected' : ''}>${esc(t('subQty'))}</option></select>`, 1)}
          ${fld(t('qty'), inp('qty', fm.qty, 'inputmode="decimal"'), 1)}</div>${fld(t('comments'), inp('note', fm.note))}${byF(fm)}${saveBtns('savemove')}</div></td></tr>` : ''}`).join('')}</table></div>` : `<p class="mt-sub">${esc(t('invNone'))}</p>`;
    const ord = `${fo ? `<div class="mt-box"><div class="grid2">${fld(t('ordName'), inp('name', fo.name, 'list="mtItems"'), 1)}${fld(t('qty'), inp('qty', fo.qty, 'inputmode="decimal"'), 1)}${fld(t('glose'), inp('glose', fo.glose))}</div>
        ${fld(t('ordDescr'), area('descr', fo.descr))}${fld(t('comments'), area('comment', fo.comment))}${byF(fo)}${saveBtns('saveorder')}</div>` : st.form ? '' : `<button type="button" class="btn primary" data-mact="new" data-v="consOrder">＋ ${esc(t('newOrder'))}</button>`}
      <div style="overflow-x:auto"><table class="mt-t"><tr><td><b>${esc(t('ordName'))}</b></td><td><b>${esc(t('ordDescr'))}</b></td><td><b>${esc(t('qty'))}</b></td><td><b>${esc(t('glose'))}</b></td><td><b>${esc(t('comments'))}</b></td></tr>
        ${O.map(o => `<tr><td>${esc(o.name)}<div class="mt-sub">${esc(ddmm(o.date))}</div></td><td>${esc(o.descr || '')}</td><td class="mt-n">${esc(nf(o.qty))}</td><td>${esc(o.glose || '—')}</td><td>${esc(o.comment || '')}<div>${voidBox(o.uid)}</div></td></tr>`).join('') || `<tr><td colspan="5">—</td></tr>`}</table></div>`;
    return `<section class="card"><h3>${esc(t('invTitle'))}</h3><p class="mt-sub">${esc(t('invAuto'))}</p>${inv}</section><section class="card"><h3>${esc(t('ordersT'))}</h3>${poBox()}${ord}</section>` + poAnalysis();
  }
  // Zhax 23-12-2026: análise das compras importadas (últimos 90 dias): gasto por fornecedor e artigos mais comprados
  function poAnalysis() {
    const since = Date.now() - 90 * 86400000, O = M.effective(st.entries).filter(e => e.kind === 'consOrder' && (e.t || 0) >= since && typeof e.lineTotal === 'number');
    if (!O.length) return '';
    const sum = (key) => { const m = {}; O.forEach(o => { const k = key(o) || '—'; m[k] = m[k] || { kg: 0, n: 0, qty: 0, cur: o.currency || '' }; m[k].kg += o.lineTotal; m[k].n++; m[k].qty += Number(o.qty) || 0; }); return Object.keys(m).map(k => Object.assign({ k }, m[k])).sort((a, b) => b.kg - a.kg); };
    const money = v => esc(Number(v).toLocaleString(C.lang() === 'pt' ? 'pt-PT' : 'en-GB', { maximumFractionDigits: 0 }));
    const bySup = sum(o => o.supplier), byItem = sum(o => o.name).slice(0, 10), tot = O.reduce((a, o) => a + o.lineTotal, 0);
    return `<section class="card"><h3>${esc(t('paTitle'))}</h3><p class="mt-sub">${esc(t('paNote', { n: O.length }))} · <b>${money(tot)} ${esc(O[0].currency || '')}</b></p>
      <h4>${esc(t('paSup'))}</h4><table class="mt-t">${bySup.map(x => `<tr><td>${esc(x.k)}</td><td class="mt-n">${x.n}</td><td class="mt-n">${money(x.kg)} ${esc(x.cur)}</td><td class="mt-n">${tot ? Math.round(x.kg / tot * 100) : 0} %</td></tr>`).join('')}</table>
      <h4>${esc(t('paItems'))}</h4><table class="mt-t">${byItem.map(x => `<tr><td>${esc(x.k)}</td><td class="mt-n">${esc(nf(x.qty))}</td><td class="mt-n">${money(x.kg)} ${esc(x.cur)}</td></tr>`).join('')}</table></section>`;
  }
  // Zhax 18-12-2026: importar uma Ordem de Compra (PDF com texto) → uma encomenda por artigo, depois de conferir
  function poBox() {
    const f = st.form;
    if (f && f.kind === 'poImport') {
      const P = f.po, dup = M.orders(st.entries).some(o => o.poNo && o.poNo === P.poNo);
      const money = v => v === null || v === undefined ? '—' : esc(Number(v).toLocaleString(C.lang() === 'pt' ? 'pt-PT' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
      return `<div class="mt-box"><p><b>${esc(t('poNo'))}:</b> ${esc(P.poNo || '—')} · ${esc(ddmm(P.date))} · ${esc(P.supplier || '—')}${P.extDoc ? ' · ' + esc(P.extDoc) : ''}</p>
        ${dup ? `<p class="mt-bad">${esc(t('poDup'))}</p>` : ''}${P.warnings.length ? `<p class="mt-sub">${esc(t('poWarn'))}: ${esc(P.warnings.join(', '))}</p>` : ''}
        <div style="overflow-x:auto"><table class="mt-t"><tr><td></td><td><b>${esc(t('poArt'))}</b></td><td><b>${esc(t('ordName'))}</b></td><td><b>${esc(t('qty'))}</b></td><td><b>${esc(t('poDelivery'))}</b></td><td><b>${esc(t('poPrice'))}</b></td><td><b>${esc(t('poTotal'))}</b></td></tr>
        ${P.lines.map((x, i) => `<tr><td><input type="checkbox" data-mf="sel_${i}" ${f['sel_' + i] !== false ? 'checked' : ''}></td><td>${esc(x.article)}</td><td>${esc(x.description)}${x.dims ? ' · ' + esc(x.dims) : ''}${catMatch(x) ? `<div class="mt-sub">✓ ${esc(t('poInCat'))}: ${esc(catMatch(x).name)}</div>` : `<label class="mt-sub"><input type="checkbox" data-mf="cat_${i}" ${f['cat_' + i] !== false ? 'checked' : ''}> ${esc(t('poToCat'))}</label>`}</td><td class="mt-n">${esc(nf(x.qty))} ${esc(x.unit || '')}</td><td>${esc(ddmm(x.delivery))}</td><td class="mt-n">${money(x.unitPrice)}</td><td class="mt-n">${money(x.total)}</td></tr>`).join('') || `<tr><td colspan="7">—</td></tr>`}</table></div>
        <p class="mt-sub">${esc(t('poTotalDoc'))}: ${money(P.total)} ${esc(P.currency || '')} · ${esc(t('poNote'))} ${esc(t('poCatNote'))}</p>${byF(f)}${saveBtns('savepo')}</div>`;
    }
    return st.form ? '' : `<label class="btn">📄 ${esc(t('poImport'))}<input type="file" id="poFile" accept="application/pdf,.pdf,.xlsx,.xls,.csv" hidden></label><p class="mt-sub">${esc(t('poImportNote'))}</p>`;
  }
  const catMatch = x => { const k = v => String(v || '').toLowerCase().replace(/\s+/g, ' ').trim(); return M.consCatalog(st.entries).find(c => k(c.name) === k(x.description)) || null; };
  async function poRead(file) {
    if (!window.POImport) return C.toast(t('poFail'));
    try {
      // Zhax 23-12-2026: também Excel (ordem de compra, lista de artigos ou catálogo)
      const isPdf = /\.pdf$/i.test(file.name || '') || file.type === 'application/pdf';
      let P;
      if (isPdf) P = window.POImport.parsePO(await window.POImport.readPdf(file));
      else { if (!window.XLSX) return C.toast(t('poFail')); const wb = window.XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
        P = window.POImport.parseSheet(window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' })); }
      if (!P.lines.length) return C.toast(t('poNoLines'));
      st.form = { kind: 'poImport', po: P, by: C.operator ? C.operator() : '' }; C.render();
    } catch (e) { C.toast(t('poFail')); }
  }
  document.addEventListener('change', e => { if (e.target && e.target.id === 'poFile' && e.target.files && e.target.files[0]) { poRead(e.target.files[0]); e.target.value = ''; } });
  async function savePo() {
    const f = st.form, P = f.po, sel = P.lines.map((x, i) => Object.assign({ i }, x)).filter(x => f['sel_' + x.i] !== false), pick = sel.filter(x => x.qty > 0);
    const toCat = sel.filter(x => !catMatch(x) && f['cat_' + x.i] !== false);
    if (!pick.length && !toCat.length) return errs(['qty']);
    const s = sh(), now = Date.now();
    const unitOf = u => { const k = String(u || '').toLowerCase().replace(/[^a-z]/g, ''); return M.UNITS.indexOf(k) >= 0 ? k : ({ und: 'un', unid: 'un', uni: 'un', pc: 'un', pcs: 'un', lt: 'l', ltr: 'l', mt: 'm', cxs: 'cx', pares: 'par' }[k] || 'un'); };
    try {
      for (const x of toCat) await C.add({ prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: today(), time: hhmm(now),
        kind: 'consItem', itemId: 'ci-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: x.description, dims: x.dims || '', descr: [x.article, P.supplier].filter(Boolean).join(' · '),
        unit: unitOf(x.unit), required: null, source: P.source || 'pdf', by: f.by });
      if (toCat.length) await reload();
      for (const x of pick) {
        const c = catMatch(x);
        await C.add({ prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: today(), time: hhmm(now),
          kind: 'consOrder', name: x.description, descr: [x.article, x.refs.join(' · ')].filter(Boolean).join(' · '), qty: x.qty, glose: '', comment: [P.supplier, x.delivery ? t('poDelivery') + ' ' + ddmm(x.delivery) : ''].filter(Boolean).join(' · '),
          itemId: c ? c.itemId : null, poNo: P.poNo, poDate: P.date || null, supplier: P.supplier, extDoc: P.extDoc || null, article: x.article, unit: x.unit, delivery: x.delivery || null,
          unitPrice: x.unitPrice, lineTotal: x.total, currency: P.currency || null, costCentre: x.costCentre || null, source: 'pdf', by: f.by });
      }
    } catch (e) { C.toast(t('saveFailed')); return; }
    if (f.by) C.setOperator(f.by);
    st.form = null; await reload(); C.toast(t('poSaved', { n: pick.length }) + (toCat.length ? ' · ' + t('poCatSaved', { n: toCat.length }) : '')); C.render();
  }
  async function saveMove() {
    const f = st.form, q = M.num(f.qty), d = q === null || isNaN(q) ? null : (f.dir === '-' ? -Math.abs(q) : Math.abs(q));
    if (errs(M.validateStockMove({ itemId: f.itemId, delta: d }))) return;
    await save({ kind: 'stockMove', itemId: f.itemId, delta: d, note: String(f.note || '').trim(), by: f.by });
  }
  async function saveOrder() {
    const f = st.form; if (errs(M.validateOrder(f))) return;
    await save({ kind: 'consOrder', name: f.name.trim(), descr: String(f.descr || '').trim(), qty: M.num(f.qty), glose: String(f.glose || '').trim(), comment: String(f.comment || '').trim(), by: f.by });
  }
  function vCons() {
    const sm = shiftSum(), day = M.shiftSummary(st.entries, sh().day), f = st.form && st.form.kind === 'consumable' ? st.form : null;
    const tot = list => list.length ? `<table class="mt-t">${list.map(x => `<tr><td>${esc(x.item)}</td><td class="mt-n">${esc(nf(x.qty))}</td><td>${esc(t('u_' + x.unit))}</td></tr>`).join('')}</table>` : `<p class="mt-sub">—</p>`;
    const CAT = M.consCatalog(st.entries), ci = f ? CAT.find(x => x.itemId === f.itemId) : null;
    const itemFld = !f ? '' : CAT.length ? fld(t('catPick'), `<select data-mf="itemId"><option value="">${esc(t('catFree'))}</option>${CAT.map(x => opt(x.itemId, f.itemId, x.name + (x.dims ? ' · ' + x.dims : ''))).join('')}</select>`, 1)
      + (ci ? `<p class="mt-sub">${esc([ci.dims, ci.descr].filter(Boolean).join(' · '))}</p>` : fld(t('item'), inp('item', f.item, 'list="mtItems"'), 1)) : fld(t('item'), inp('item', f.item, 'list="mtItems"'), 1);
    return `<section class="card">${f ? `<div class="mt-box">${itemFld}<div class="grid2">
        ${fld(t('qty'), inp('qty', f.qty, 'inputmode="decimal"'), 1)}${fld(t('unit'), `<select data-mf="unit">${M.UNITS.map(u => opt(u, f.unit, t('u_' + u))).join('')}</select>`, 1)}
        ${fld(t('line'), lineSel(f.lineId))}</div>${itemList()}${fld(t('purpose'), inp('purpose', f.purpose))}${byF(f)}${saveBtns('savecons')}</div>`
        : newBtn('consumable', t('newCons'))}</section>
      <section class="card"><h3>${esc(t('totShift'))}</h3>${tot(sm.consumableTotals)}<h3>${esc(t('totDay'))} ${esc(ddmm(sh().day))}</h3>${tot(day.consumableTotals)}</section>
      <section class="card"><h3>${esc(t('t_cons'))}</h3>${sm.consumables.map(r => `<div class="mt-item"><div><b>${esc(r.item)}</b>${r.dims ? ' (' + esc(r.dims) + ')' : ''} · ${esc(nf(r.qty))} ${esc(t('u_' + r.unit))}${r.lineId ? ' · ' + esc(lineName(r.lineId)) : ''}${r.purpose ? ' · ' + esc(r.purpose) : ''}</div>
        ${meta(r)}<div>${voidBox(r.uid)}</div></div>`).join('') || `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }
  async function saveCons() {
    const f = st.form, ci = M.consCatalog(st.entries).find(x => x.itemId === f.itemId);
    if (ci) f.item = ci.name;
    if (errs(M.validateConsumable(f))) return;
    await save({ kind: 'consumable', itemId: ci ? ci.itemId : null, dims: ci ? ci.dims || '' : '', item: f.item.trim(), qty: M.num(f.qty), unit: f.unit, lineId: f.lineId || null, purpose: f.purpose.trim(), by: f.by.trim() });
  }

  // ----- catálogo de consumíveis (v2.15.0 / v0.18.0, Zhax 16-11-2026): nome, dimensões, descrição -----
  function vCatalog() {
    const CAT = M.consCatalog(st.entries), f = st.form && st.form.kind === 'consItem' ? st.form : null;
    return `<section class="card">${f ? `<div class="mt-box"><div class="grid2">${fld(t('item'), inp('name', f.name), 1)}${fld(t('dims'), inp('dims', f.dims))}
        ${fld(t('unit'), `<select data-mf="unit">${M.UNITS.map(u => opt(u, f.unit, t('u_' + u))).join('')}</select>`, 1)}${fld(t('required'), inp('required', f.required, 'inputmode="decimal"'))}</div>
        ${fld(t('descr'), area('descr', f.descr))}${byF(f)}${saveBtns('saveitem')}</div>` : newBtn('consItem', t('newItem'))}</section>
      <section class="card"><h3>${esc(t('t_catalog'))}</h3>${CAT.length ? `<div style="overflow-x:auto"><table class="mt-t"><tr><td><b>${esc(t('item'))}</b></td><td><b>${esc(t('dims'))}</b></td><td><b>${esc(t('unit'))}</b></td><td></td></tr>${CAT.map(x => `<tr><td>${esc(x.name)}${x.descr ? `<br><small class="mt-sub">${esc(x.descr)}</small>` : ''}</td><td>${esc(x.dims || '—')}</td><td>${esc(t('u_' + x.unit))}</td>
        <td><button type="button" class="btn small" data-mact="itemedit" data-uid="${esc(x.itemId)}">${esc(t('editItem'))}</button> <button type="button" class="btn small" data-mact="itemrm" data-uid="${esc(x.itemId)}">${esc(t('removeItem'))}</button></td></tr>`).join('')}</table></div>` : `<p class="mt-sub">${esc(t('none'))}</p>`}</section>`;
  }
  async function saveItem() {
    const f = st.form;
    if (errs(M.validateConsItem(f))) return;
    const id = f.itemId || ('ci-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    const old = M.consCatalog(st.entries).find(x => x.itemId === f.itemId), req = String(f.required || '').trim() === '' ? null : M.num(f.required);
    if (req !== null && (isNaN(req) || req < 0)) return errs(['qty']);
    if ((old ? (old.required === undefined ? null : old.required) : null) !== req && ['admin', 'pm', 'head', 'chief', 'sup'].indexOf(f.byRole) < 0 && C.who) return C.toast(t('reqOnlyTop'));
    await save({ kind: 'consItem', itemId: id, name: f.name.trim(), dims: String(f.dims || '').trim(), descr: String(f.descr || '').trim(), unit: f.unit, required: req, by: f.by.trim() });
  }

  // ---------- formulários novos ----------
  function newForm(kind, ref) {
    const by = C.operator() || '';
    const F = {
      shift: { tasks: [{ type: '', description: '' }], notes: '' },
      stop: { stopKind: '', code: '', lineId: '', equipment: '', startTime: '', endTime: '', description: '', action: '', consumables: '', comments: '' },
      secLogin: { sec: ref, pm: [], bds: [], rolls: [], plans: [], notes: '' },
      secLogout: { sec: ref, pcts: [], comments: '' },
      rollAwait: { passage: '', rollId: '', spec: '', diameter: '', state: 'normal', note: '' },
      stockMove: { itemId: ref || '', qty: '', dir: '+', note: '' },
      consOrder: { name: '', descr: '', qty: '', glose: '', comment: '' },
      rollFlute: { awaitUid: ref, startTime: '' },
      rollFluteEnd: { fluteUid: ref, endTime: '' },
      rollCare: { fluteUid: ref, result: '', note: '' },
      rcPlan: { passage: '', note: '' },
      rcWork: { planUid: ref, people: '', eta: '', note: '' },
      rcDone: { workUid: ref },
      work: { workType: '', stopUid: '', pmJobUid: '', lineId: '', equipment: '', startTime: '', endTime: '', description: '', parts: [{ item: '', qty: '', unit: 'un' }], doneBy: '' },
      pmJob: { week: week(), dueDate: (M.weekRange(week()) || [])[1] || '', lineId: '', equipment: '', task: '', responsible: '', taskId: '' },
      pmUpdate: { jobUid: ref, status: '', progressPct: '', newDue: '', doneBy: '', note: '' },
      rollCheck: { passageId: ref, week: M.weekOf(today()), condition: '', note: '' },
      brushCheck: { passageId: ref, state: '', note: '' },
      rollMeasure: { passageId: ref, date: today(), diaFast: '', diaSlow: '', note: '' },
      rollChange: { passageId: ref, date: today(), reason: '', refluted: true, newFast: '', newSlow: '', diaFast: '', diaSlow: '', note: '', doneBy: '' },
      rollHours: { kind: 'rollConfig', scope: 'hours', group: 'B1', hours: '', reason: '', pin: '' },
      rollIds: { kind: 'rollConfig', scope: 'rollIds', passageId: ref, rollFast: (M.rollIdsOf(ref, st.entries) || {}).fast || '', rollSlow: (M.rollIdsOf(ref, st.entries) || {}).slow || '', reason: '', pin: '' },
      consumable: { item: '', itemId: '', qty: '', unit: 'un', lineId: '', purpose: '' },
      consItem: { itemId: '', name: '', dims: '', descr: '', unit: 'un', required: '' },
      note: { topic: '', lineId: '', equipment: '', text: '' }
    }[kind];
    st.form = Object.assign({ kind, by }, F); st.act = null;
  }

  // ---------- eventos ----------
  function keep() { const y = window.scrollY; C.render(); window.scrollTo(0, y); }
  // lista de preventiva com o estado desta semana (escolher no registo do turno)
  const pmCat = () => C.pmTasks ? M.pmCatalog(C.pmTasks(), st.entries, today(), week()) : [];
  async function saveShift() {
    const f = st.form, s = sh(), CAT = pmCat();
    const tasks = f.tasks.filter(x => x.type).map(x => {
      const c = x.type === 'preventive' ? CAT.find(k => k.id === x.taskId) : null;
      return { type: x.type, description: x.type !== 'preventive' ? String(x.description || '').trim() : '', taskId: c ? c.id : null, pmLabel: c ? c.task.code + ' · ' + c.task.asset + ' — ' + c.task.task : '' };
    });
    if (errs(M.validateShift({ prodDay: s.day, period: s.period, tasks, by: f.by, needPmTask: CAT.length > 0 }))) return;
    // v2.16.0 / v0.19.0: cada trabalho de preventiva escolhido fica planeado para esta semana (se ainda não tiver trabalho em aberto)
    const w = week(), due = (M.weekRange(w) || [])[1] || today(), now = Date.now();
    const jobs = tasks.filter(x => x.taskId).map(x => CAT.find(k => k.id === x.taskId)).filter(c => c && !c.openJob);
    try {
      for (const c of jobs) await C.add({ kind: 'pmJob', prodDay: s.day, period: s.period, shift: s.day + '/' + s.period, crew: C.crewOf(s.day, s.period), t: now, date: today(), time: hhmm(now),
        week: w, dueDate: due, lineId: null, equipment: c.task.code + ' ' + c.task.asset, task: c.task.task + ' — ' + t('fq_' + c.task.freq), taskId: c.id, taskFreq: c.task.freq, responsible: f.by.trim(), by: f.by.trim() });
    } catch (e) { C.toast(t('saveFailed')); return; }
    await save({ kind: 'shift', tasks, notes: f.notes.trim(), by: f.by.trim() }, jobs.length ? t('saved') + ' ' + t('pmJobsPlanned', { n: jobs.length }) : null);
  }
  const SAVE = { savepo: savePo, savemove: saveMove, saveorder: saveOrder, savesecin: saveSecIn, savesecout: saveSecOut, saverfawait: saveRfAwait, saverfstart: saveRfStart, saverfend: saveRfEnd, saverfcare: saveRfCare,
    savercplan: saveRcPlan, savercwork: saveRcWork, savercdone: saveRcDone, saveshift: saveShift, saveitem: saveItem,
    savestop: saveStop, savework: saveWork, savepm: savePm, savepmup: savePmUp, saverchk: saveRollCheck, saverchg: saveRollChange, savecons: saveCons,
    savebrush: saveBrush, savemeas: saveMeasure, saverset: saveRollSet, savenote: saveNote, savepmdone: savePmDone };
  document.addEventListener('click', async e => {
    const el = e.target.closest('[data-mact]');
    if (!el) return;
    const a = el.dataset.mact, v = el.dataset.v, uid = el.dataset.uid;
    if (a === 'tab') { st.tab = v; st.form = null; st.act = null; if (C.open) C.open(); keep(); return; }
    if (a === 'new') { newForm(v, uid); keep(); return; }
    if (a === 'secin') { if (C.who) { st.form = { kind: 'secGate', sec: v, whopin: '' }; keep(); return; } newForm('secLogin', v); keep(); return; }
    if (a === 'secgate' && st.form && st.form.kind === 'secGate') {
      const w = await C.who(st.form.whopin); if (w.err) return C.toast(w.err);
      const sec = st.form.sec; newForm('secLogin', sec); Object.assign(st.form, { by: w.title, byRole: w.role, gated: true }); keep(); return;
    }
    if (a === 'secout') { newForm('secLogout', v); keep(); return; }
    if (a === 'secpick' && st.form && st.form.kind === 'secLogin') { const L = st.form[v], i = L.indexOf(uid); if (el.checked && i < 0) L.push(uid); if (!el.checked && i >= 0) L.splice(i, 1); return; }
    if (a === 'bdadd' && st.form && st.form.bds) { st.form.bds.push({ mill: '', description: '', consumables: '', techs: '', eta: '' }); keep(); return; }
    if (a === 'bdrm' && st.form && st.form.bds) { st.form.bds.splice(Number(v), 1); keep(); return; }
    if (a === 'rfstart') { newForm('rollFlute', uid); keep(); return; }
    if (a === 'rfend') { newForm('rollFluteEnd', uid); keep(); return; }
    if (a === 'rfcare') { newForm('rollCare', uid); keep(); return; }
    if (a === 'rcstart') { newForm('rcWork', uid); keep(); return; }
    if (a === 'rcdone') { newForm('rcDone', uid); keep(); return; }
    if (a === 'pmup') { newForm('pmUpdate', uid); keep(); return; }
    if (a === 'rchk') { newForm('rollCheck', uid); keep(); return; }
    if (a === 'rline') { st.rollLine = v; st.form = null; keep(); return; }
    if (a === 'rbrush') { newForm('brushCheck', uid); keep(); return; }
    if (a === 'pmfilter') { st.pmFilter = v; keep(); return; }
    if (a === 'pmplan') { newForm('pmJob'); pickTask(uid); keep(); return; }
    if (a === 'pmdone' || a === 'pmdonemany') { st.form = { kind: 'pmDone', many: a === 'pmdonemany', taskIds: a === 'pmdone' ? [uid] : [], doneOn: today(), doneBy: C.operator ? C.operator() || '' : '', note: '', by: C.operator ? C.operator() || '' : '' }; keep(); return; }
    if (a === 'pmtick' && st.form && st.form.kind === 'pmDone') { const L = st.form.taskIds, i = L.indexOf(uid); if (el.checked && i < 0) L.push(uid); if (!el.checked && i >= 0) L.splice(i, 1); keep(); return; }
    if (a === 'pmtickall' && st.form && st.form.kind === 'pmDone') {
      const CAT = M.pmCatalog(C.pmTasks(), st.entries, today(), week()), fl = st.pmFilter || 'due';
      st.form.taskIds = CAT.filter(c => fl === 'all' ? true : fl === 'late' ? c.overdue : c.pickable).map(c => c.id); keep(); return;
    }
    if (a === 'rmeas') { newForm('rollMeasure', uid); keep(); return; }
    if (a === 'rfilter') { st.rollFilter = v; keep(); return; }
    if (a === 'rsethours') { newForm('rollHours'); keep(); return; }
    if (a === 'rsetids') { newForm('rollIds', uid); keep(); return; }
    if (a === 'rhours' && C.rollHoursRefresh) { C.rollHoursRefresh().then(ok => { C.toast(ok ? t('saved') : t('hoursNone')); C.render(); }); return; }
    if (a === 'rchg') { newForm('rollChange', uid); keep(); return; }
    if (a === 'cancel') { st.form = null; st.act = null; keep(); return; }
    if (a === 'taskadd' && st.form && st.form.tasks) { st.form.tasks.push({ type: v || '', description: '' }); keep(); return; }
    if (a === 'taskrm' && st.form && st.form.tasks) { st.form.tasks.splice(Number(v), 1); keep(); return; }
    if (a === 'itemedit') { const it = M.consCatalog(st.entries).find(x => x.itemId === uid); if (it) { st.form = { kind: 'consItem', itemId: it.itemId, name: it.name, dims: it.dims || '', descr: it.descr || '', unit: it.unit, required: it.required === null || it.required === undefined ? '' : String(it.required), by: C.operator() || '' }; st.act = null; } keep(); return; }
    if (a === 'itemrm') { const it = M.consCatalog(st.entries).find(x => x.itemId === uid); if (it) await save({ kind: 'consItem', itemId: it.itemId, name: it.name, dims: it.dims || '', descr: it.descr || '', unit: it.unit, required: it.required === undefined ? null : it.required, removed: true, by: C.operator() || it.by }, t('removed')); return; }
    if (a === 'addpart' && st.form && st.form.parts) { st.form.parts.push({ item: '', qty: '', unit: 'un' }); keep(); return; }
    if (a === 'wk') { const r = M.weekRange(week()); if (r) st.week = M.weekOf(M.addDays(r[0], 7 * Number(v))); keep(); return; }
    if (a === 'voidask') { st.act = { uid, reason: '', by: C.operator() || '' }; keep(); return; }
    if (a === 'voidsave') {
      const x = st.act;
      if (x && C.who) { const w = await C.who(x.pin); if (w.err) return C.toast(w.err); x.by = w.title; }
      if (!x || !String(x.reason).trim() || !String(x.by).trim()) return C.toast(t('fill') + ': ' + t('voidReason') + ', ' + t('name'));
      const target = st.entries.find(r => r.uid === x.uid);
      const s0 = st.sh;
      if (target && target.prodDay) st.sh = { day: target.prodDay, period: target.period || 'D' };   // anulação vai para o dia do registo anulado
      await save({ kind: 'void', voids: x.uid, voidsKind: target ? target.kind : null, reason: String(x.reason).trim(), by: String(x.by).trim() }, t('voided'));
      st.sh = s0; C.render(); return;
    }
    if (SAVE[a] && st.form && C.who && !st.form.gated) {   // PIN → título da função (e quem fez / responsável)
      const w = await C.who(st.form.whopin || st.form.pin); if (w.err) return C.toast(w.err);
      st.form.by = w.title; st.form.byRole = w.role;
      if ('doneBy' in st.form && !String(st.form.doneBy || '').trim()) st.form.doneBy = w.title;
      if ('responsible' in st.form && !String(st.form.responsible || '').trim()) st.form.responsible = w.title;
    }
    if (SAVE[a] && st.form) { el.disabled = true; try { await SAVE[a](); } finally { el.disabled = false; } }
  });
  // Tarefa escolhida da lista: preenche o equipamento e o trabalho (podem ser ajustados)
  function pickTask(id) {
    const tk = (C.pmTasks ? C.pmTasks() : []).find(x => x.id === id);
    st.form.taskId = tk ? tk.id : '';
    if (tk) { st.form.equipment = tk.code + ' ' + pmName(tk.asset); st.form.task = pmName(tk.task) + ' — ' + t('fq_' + tk.freq); }
  }
  function onField(el, isChange) {
    if (el.dataset.mf === 'vreason' && st.act) { st.act.reason = el.value; return; }
    if (el.dataset.mf === 'vby' && st.act) { st.act.by = el.value; return; }
    if (el.dataset.mf === 'vpin' && st.act) { st.act.pin = el.value; return; }
    if (el.dataset.mf && st.form) {
      const k = el.dataset.mf;
      st.form[k] = el.type === 'checkbox' ? el.checked : el.value;
      if (st.form.kind === 'stop' && (k === 'startTime' || k === 'endTime')) { const d = M.minsBetween(st.form.startTime, st.form.endTime); const o = el.closest('.mt-box') && el.closest('.mt-box').querySelector('[data-durout]'); if (o) o.value = d !== null ? String(d) : '—'; }   // v2.27.0: campo Duração (min)
      if (isChange && el.tagName === 'SELECT') {
        if (k === 'category' || k === 'stopKind') st.form.code = '';
        if (k === 'itemId' && st.form.kind === 'consumable') { const ci = M.consCatalog(st.entries).find(x => x.itemId === el.value); if (ci) st.form.unit = ci.unit; }
        if (k === 'taskId' && st.form.kind === 'pmJob') pickTask(el.value);
        keep();
      }
      return;
    }
    if (el.dataset.mtask && st.form && st.form.tasks) { const [i, k] = el.dataset.mtask.split('|'); if (st.form.tasks[+i]) st.form.tasks[+i][k] = el.value; if (isChange && (k === 'type' || k === 'taskId')) keep(); return; }
    if (el.dataset.mbd && st.form && st.form.bds) { const [i, k] = el.dataset.mbd.split('|'); if (st.form.bds[+i]) st.form.bds[+i][k] = el.value; return; }
    if (el.dataset.mpct !== undefined && st.form && st.form.pcts) { st.form.pcts[+el.dataset.mpct] = el.value; return; }
    if (el.dataset.mp && st.form && st.form.parts) { const [i, k] = el.dataset.mp.split('|'); if (st.form.parts[+i]) st.form.parts[+i][k] = el.value; return; }
    if (!isChange) return;
    if (el.id === 'mDay' && /^\d{4}-\d{2}-\d{2}$/.test(el.value)) { st.sh = Object.assign({}, sh(), { day: el.value }); st.form = null; keep(); }
    if (el.id === 'mPeriod') { st.sh = Object.assign({}, sh(), { period: el.value === 'N' ? 'N' : 'D' }); st.form = null; keep(); }
    if (el.id === 'mWeek' && M.validWeek(el.value.trim().toUpperCase())) { st.week = el.value.trim().toUpperCase(); keep(); }
  }
  document.addEventListener('input', e => { if (e.target.closest && e.target.closest('[data-mf],[data-mp],[data-mtask],[data-mbd],[data-mpct]')) onField(e.target, false); });
  document.addEventListener('change', e => { if (e.target.dataset && (e.target.dataset.mf !== undefined || e.target.dataset.mp !== undefined || e.target.dataset.mtask !== undefined || e.target.dataset.mbd !== undefined || e.target.dataset.mpct !== undefined || /^m(Day|Period|Week)$/.test(e.target.id))) onField(e.target, true); });

  // Estilos próprios (prefixo mt-), para ficar igual nas duas apps
  if (!document.getElementById('mt-css')) {
    const s = document.createElement('style'); s.id = 'mt-css';
    s.textContent = '.mt-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px}.mt-f{display:block;font-size:13px;color:#5b6a60;margin:6px 0}' +
      '.mt-f input,.mt-f select,.mt-f textarea,.mt-part input,.mt-part select{display:block;width:100%;min-width:0;margin-top:3px;font:inherit;font-size:16px;padding:9px 10px;border:1px solid #c9d2c8;border-radius:9px;background:#fff;color:#16211a;box-sizing:border-box}' +
      '.mt-req>:first-child{}.mt-req{font-weight:600}.mt-part{display:grid;grid-template-columns:3fr 1fr 1fr;gap:6px;margin:4px 0}' +
      '.mt-box{background:#f6f7f4;border:1px solid #dde3dc;border-radius:10px;padding:10px;margin:8px 0}.mt-item{border-bottom:1px solid #dde3dc;padding:9px 0}.mt-item:last-child{border-bottom:0}' +
      '.mt-sub{color:#5b6a60;font-size:13px;margin:3px 0}.mt-c{display:inline-block;border-radius:999px;padding:1px 8px;font-size:12px;font-weight:600;background:#e2e8f0;color:#475569;margin:2px 2px}' +
      '.mt-ok{background:#dcfce7;color:#15803d}.mt-warn{background:#fef3c7;color:#b45309}.mt-bad{background:#fee2e2;color:#b91c1c}' +
      '.mt-late{border-left:4px solid #b91c1c;padding-left:8px}.mt-bn{border-radius:10px;padding:10px 12px;margin:0 0 10px;font-weight:600;cursor:pointer;background:#fee2e2;color:#b91c1c}' +
      '.mt-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;text-align:center;margin:6px 0}.mt-kpi div{background:#f6f7f4;border-radius:10px;padding:8px 4px}' +
      '.mt-kpi b{display:block;font-size:20px}.mt-kpi span{font-size:11px;color:#5b6a60}.mt-t{width:100%;border-collapse:collapse;font-size:14px}.mt-t td{border-bottom:1px solid #dde3dc;padding:5px 4px}' +
      '.mt-amb{color:#b45309}.mt-bn.mt-amb{background:#fef3c7;color:#b45309}.mt-grp{margin:12px 0 2px;font-size:15px;border-bottom:2px solid #dde3dc}.mt-n{text-align:right;font-variant-numeric:tabular-nums}.mt-chk{display:flex;align-items:center;gap:8px;font-size:14px;margin:6px 0}.mt-chk input{width:20px;height:20px}';
    document.head.appendChild(s);
  }

  return { view, reload, warnings, warnText, banners, t, setTab: v => { st.tab = v; }, entries: () => st.entries, add: rec => save(rec) };
};
