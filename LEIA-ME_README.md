# FMO - Silo Cereais (antes Grain-Mgt) · v0.29.1

> **v0.29.1 (23-12-2026):** mudança segura para outro computador: depois de trazer os dados para o novo, o antigo mostra «Não registe aqui» e deixa de enviar; «Enviar agora» actualiza sempre a cópia.
> *EN:* safe move to another computer: once the data is brought back on the new one, the old one shows “Do not record here” and stops sending; “Send now” always refreshes the backup.

> **v0.29.0 (23-12-2026):** fecho do turno — no logout cada separador (Paragens, Recepção, Silos, CQ, Manutenção, FSSC, trabalhos) tem de estar completo ou levar % feito e motivo; esses pontos aparecem ao turno seguinte como «Pontos em aberto». Secador: milho húmido seguido da entrada (kg, humidade) à saída seca para o silo (kg, humidade, silo, quebra). Silos D/M sem a coluna MTD. Monitorização do CQ só com silos de milho (também no resumo). Login da manutenção pede PIN (líder de manutenção, supervisor e acima). FSSC: separador «Consumíveis» (materiais de limpeza, % do mínimo, aviso). Reclamações: 2 anos (abertas e fechadas), importação de PDF. Relatórios de CQ, Manutenção e FSSC em Excel, como na Moagem de Milho. Manutenção: importar ordem de compra ou lista em PDF ou Excel para o catálogo, com análise das compras. Cópia semanal no Dropbox e limpeza de leituras antigas (ver Definições).
> *EN:* shift close — at logout each tab (Stoppages, Intake, Silos, QC, Maintenance, FSSC, jobs) must be complete or carry % done and a reason; these show to the next shift as “Open points”. Drier: wet maize tracked from entry (kg, moisture) to dry exit to the silo (kg, moisture, silo, shrink). D/M silos without the MTD column. QC monitoring only maize silos (summary too). Maintenance login asks for a PIN (maintenance leader, supervisor and above). FSSC: “Consumables” tab (cleaning materials, % of minimum, alert). Complaints: 2 years (open and closed), PDF import. QC, Maintenance and FSSC reports in Excel, as in Maize Mill. Maintenance: import a purchase order or list from PDF or Excel into the catalogue, with purchases analysis. Weekly Dropbox copy and clearing of old readings (see Settings).

> **v0.28.0 (22-12-2026):** reclamações com vários motivos; Definições abrem sem PIN com a sessão de Início activa (função com direito); notas do rodapé removidas, só o número da versão; reclamações: «Corrigir» (Chief Miller e acima) e importação do Excel, como na Moagem de Milho.
> *EN:* complaints take several reasons; Settings open without a PIN during an active Home session (allowed role); footer notes removed, only the version number; complaints: “Correct” (Chief Miller and above) and Excel import, as in Maize Mill.

> **v0.27.0 — Definições só para o Administrador (até haver PIN de Administrador, abrem com PIN de topo). Botão «Actualizar» no topo: envia os registos, traz plano, temperaturas e estado das bins da Dropbox e carrega a versão nova.**
>
> *EN:* v0.27.0 — Settings for the Administrator only (until an Administrator PIN is set, a top PIN opens them). "Update" button at the top: sends records, fetches plan, temperatures and bin status from Dropbox and loads the new version.

> **v0.26.0 — Tudo o que se grava entre o login e o logout do turno pertence a esse turno, seja qual for a hora (todos os separadores: produção, CQ, manutenção, FSSC). Sem turno aberto, conta a hora. Silos: «Corrigir conteúdo / quantidade» muda o cereal, a cor, o grau e/ou a quantidade sem marcar vazio (justificação e PIN; fica no registo de correções). CQ → Monitorização: só os silos com milho; histórico em gráfico (temperatura máxima dos últimos 30 dias, na cor do nível) com a humidade semanal; a lista de registos fica por baixo.**
>
> *EN:* Everything saved between shift login and logout belongs to that shift, whatever the time (all tabs: production, QC, maintenance, FSSC). With no open shift, the clock decides. Silos: "Correct contents / quantity" changes the cereal, colour, grade and/or quantity without marking the silo empty (justification and PIN; kept in the corrections log). QC → Monitoring: maize silos only; history as a chart (maximum temperature over the last 30 days, in the level colour) with weekly moisture; the record list sits below.
>
> **Também em v0.26.0 (18-12 tarde): Início com painel dos silos (stock e ocupação, estado do grão, entradas/saídas de 7 dias, lotes aceites, ocupação por silo). Sessão bloqueia após 10 min sem uso. «Corrigir estado» também muda o tipo (cor) e o grau. Produção → Movimentos em gráfico (14 dias) com resumo por silo; a lista fica por baixo. CQ → Monitorização: só silos com conteúdo e quantidade atribuídos. Relatórios: «% das actividades planeadas concluídas».**
>
> *EN:* Also in v0.26.0 (18-12 afternoon): Home silos dashboard (stock and fill, grain condition, 7-day receipts/issues, lots accepted, fill per silo). Session locks after 10 min idle. "Correct status" also changes the type (colour) and grade. Production → Movements as a chart (14 days) with a per-silo summary; the list sits below. QC → Monitoring: only silos with assigned contents and quantity. Reports: "% of planned activities completed".

> **v0.25.0 — Sessão termina após 5 min sem uso (antes 30). Paragens: hora de início e estado «Em curso» ou «Terminada»; uma paragem em curso tem botão «Terminar» e, no logout, escolhe-se «Terminada» (com hora de fim) ou «Pendente», que passa ao turno seguinte como paragem em curso. Manutenção → Avarias: área Recepção / Limpeza / Armazenagem / Transferência (em vez de Moagem), tipo Mecânica / Eléctrica / Processo / Outra, sem «Número de técnicos». Definições: secção «Geral» retirada (fica só o modo de teste); lista de trabalhos do turno numa só língua.**
>
> *EN:* Session ends after 5 min idle (was 30). Stoppages: start time and status "In progress" or "Done"; a stoppage in progress has a "Finish" button and at logout it is either "Done" (with finish time) or "Pending", which moves to the next shift as a stoppage in progress. Maintenance → Breakdowns: area Intake / Cleaning / Storage / Transfer (instead of Mill), kind Mechanical / Electrical / Process / Other, no "Number of technicians". Settings: "General" section removed (only test mode stays); shift jobs list in one language.

> **v0.24.2 — Descarga para a linha: diz que silos não aparecem na lista (0 kg registados neste telemóvel) e como os acertar (quantidade inicial ou «Corrigir quantidade»). Definições dos silos (conteúdo, capacidade): gravar pede o PIN outra vez. Depois de gravar com sucesso, o separador fica limpo para o registo seguinte.**
>
> *EN:* Discharge to line: says which silos are not in the list (0 kg on record on this phone) and how to fix them (opening quantity or "Correct quantity"). Silo settings (contents, capacity): saving asks for the PIN again. After a successful save the tab is cleared for the next record.
>

> **v0.24.1 — Logout: deixou de exigir o % de pelo menos um trabalho quando o login não tinha trabalhos (só o % dos trabalhos do login é obrigatório). O logout não pede leituras dos silos.**
>
> *EN:* Logout: no longer requires the % of at least one job when the login had no jobs (only the % of the login jobs is required). Logout asks for no silo readings.
>

> **v0.24.0 — Separadores de baixo numa só linha, como na Moagem de Milho. Gravar pede sempre o PIN, mesmo com sessão em Início (a sessão só decide que secções se alteram). O que se escreve fica no ecrã até «Cancelar» ou até gravar com sucesso; «Cancelar» junto de cada Gravar. Turno: todos os trabalhos da lista à vista no login (marcar); no logout, os outros trabalhos da lista também com % feito. Novo cartão «Reconciliação do turno»: início + recebido − descarregado ± correcções = esperado, comparado com o fim; totais por tipo e grau e movimento de cada silo (também no Excel do turno).**
>
> *EN:* Bottom tabs on a single line, as in Maize Mill. Every Save asks for the PIN, even when logged in on Home (the login only decides which sections can be edited). Typed figures stay on screen until Cancel or a successful save; Cancel next to every Save. Shift: the whole job list shown at login as tick boxes; at logout the other jobs in the list also get a % done. New "Shift reconciliation" card: start + received − discharged ± corrections = expected, checked against the end; totals by type and grade and movement of each silo (also in the shift Excel).
>

> **v0.23.0 — Nova função Administrador (PIN próprio, faz tudo o que os quatro de cima fazem). Com PIN de Administrador definido, só ele vê e altera o quadro dos PIN em Definições e repõe qualquer PIN sem o antigo. Telemóveis já em uso ficam como estavam até se definir o PIN de Administrador (pede o PIN do Chief Miller). Silos: botão «Corrigir quantidade» em cada silo (PIN de Supervisor ou acima e justificação; serve também depois de «Marcar vazio») e quadro «Correções de quantidade» (quando, silo, antes, depois, justificação, quem). Início: as secções sem direito aparecem em letra clara (sem «altera / só leitura»). Descarga para a linha: botão «Juntar silos até à quantidade» (mesma designação, ordem FIFO). Enter depois do PIN entra.**
>
> *EN:* New Administrator role (own PIN, can do everything the top four can). Once an Administrator PIN is set, only the Administrator sees and changes the PIN table in Settings and can reset any PIN without the old one. Phones already in use keep working as before until the Administrator PIN is set (needs the Chief Miller PIN). Silos: "Correct quantity" button on each silo (Supervisor-or-above PIN and justification; also works after "Mark empty") and a "Quantity corrections" log (when, silo, before, after, justification, who). Home: sections outside the role show in light text (no "can edit / read only"). Discharge to line: "Add silos to cover the quantity" button (same designation, FIFO order). Enter after the PIN logs in.
>

> **v0.22.0 — Novo separador Início: idioma, sessão (função + PIN) e resumo da semana (camiões e kg recebidos, descarga para a linha, minutos de paragem, lotes aceites / retidos / rejeitados, paragens por tipo). Com sessão iniciada os registos não pedem PIN; as secções fora da função ficam só leitura; a sessão termina ao fim de 30 min sem uso ou na mudança de turno. Novas funções CQ 1 e CQ 2 (só CQ). Paragens: total por tipo no turno; resumo do relatório Excel com paragens por tipo. Decisões de Supervisor ou acima, Definições, restauro de cópia e fecho do mês FSSC continuam a pedir o PIN (Zhax, 08-12-2026).**
>
> *EN:* New Home tab: language, session login (role + PIN) and week-to-date summary (trucks and intake kg, discharge to line, stoppage minutes, lots accepted / held / rejected, stoppages by type). While logged in, records ask no PIN; sections outside the role are read only; the session ends after 30 min idle or at the shift change. New roles QC 1 and QC 2 (QC only). Stoppages: total by type for the shift; Excel report summary with stoppages by type. Supervisor-or-above decisions, Settings, backup restore and FSSC month sign-off still ask for the PIN.
>

> **v0.21.1 — Todos os ecrãs pedem só «PIN», como na Moagem de Milho (Zhax, 03-12-2026). As regras de cada função não mudam.**
>
> *EN:* every screen asks only for "PIN", as in the Maize Mill. Role rules unchanged.
>

> **v0.21.0 — Mesma estrutura da Moagem de Milho (Zhax, 27-11-2026).** Separadores: Produção (Turno · Paragens · Recepção · Silos), Controlo de Qualidade (Monitorização · Sensores · Amostras de recepção), Manutenção (Turno · Avarias · Consumíveis), FSSC (MTD · Acções em aberto · Reclamações · Formação), Relatórios (Produção · CQ · Manutenção · FSSC, com resumo de 7 dias; só leitura) e Definições (só os quatro de cima). Só leitura sem PIN; o PIN é pedido em cada gravação. PIN por função: PM, Head Miller, Chief Miller e Supervisor alteram tudo; chefes de turno A–D (silos) Produção e CQ; chefes de turno da manutenção A–D Manutenção; FSSC 1 e 2 FSSC. Os registos gravam o título da função, sem nomes. Logout com % feito por trabalho. Os PINs antigos (supervisor e chefes de turno) são apagados uma vez: defina os PINs novos em Definições em cada telemóvel. Manutenção e FSSC voltam a ser os mesmos ficheiros da Moagem de Milho v2.27.0 (sem Rolos).
>
> *EN:* same structure as FMO - Maize Mill: tabs Production, QC, Maintenance, FSSC, Reports, Settings; read-only without a PIN; role PINs; role titles instead of names; logout with % done; old PINs wiped once, set new PINs on each phone.
>

> **v0.20.0 — Bins D/M (Zhax, 17-11-2026).** O cartão das bins D/M mostra só tipo, grau, quantidade, % cheia e movimento do mês. O logout não repete os totais do turno. A janela já não traduz a app automaticamente.
>
> **v0.19.0 — Sem balanças, tempo de ciclo, totais (Zhax, 17-11-2026).** Login e logout de turno sem leituras de balança; totais do turno pelos registos (recebido, transferido, descarregado por destino, silos esvaziados). Recepção: tempo de ciclo fosso → silo por camião (no lote ou depois, com média e máximo do dia). Manutenção: lista de tarefas e trabalhos de preventiva escolhidos da lista no registo do turno.
>
> **v0.18.0 — SG01 e manutenção (Zhax, 16-11-2026).** Descarga para a linha SG01 já não pede bin de milho sujo. Manutenção (igual na Moagem de Milho): o turno regista as tarefas (avarias com descrição; preventiva abre o separador Preventiva), sem nomes de técnicos; novo Catálogo de consumíveis (dimensões, descrição). Retirados textos de explicação da Manutenção e da FSSC.
>
> **v0.17.1 — Logótipo Carrinho no cabeçalho (Zhax, 15-11-2026).**
>
> *EN:* Carrinho logo in the header.

> **v0.17.0 — Release 5 (Zhax, 14-11-2026).** Novo nome: FMO - Silo Cereais (em inglês, FMO - Grain Silos); no ícone do telemóvel fica o nome em português. Um turno com login e sem logout abre no separador Turno e fica um alerta em todos os ecrãs até ao logout (não se limpa com «Limpar todos os avisos»).
>
> *EN:* new name FMO - Grain Silos (Portuguese name under the phone icon); a shift with a login and no logout stays open in the Shift tab with an alert until logout.

> **v0.16.0 — Preventiva — registar feita (Zhax, 14-11-2026).** Na lista de preventiva, cada tarefa tem «✓ Registar feita»: dia em que foi feita (hoje ou antes), quem fez, nota. «✓ Registar várias como feitas» deixa marcar várias tarefas (ou todas as do filtro) com o mesmo dia e nome. A tarefa deixa de estar em atraso e a próxima data conta a partir do dia em que foi feita. Uma tarefa com trabalho planeado fecha esse trabalho como feito. Tarefa sem registo de execução conta como atraso (também no relatório). Módulo de manutenção igual ao da Prodn-Mgt 2.12.0.
>
> *EN:* preventive list: "✓ Record done" on each task (date done, today or earlier, who did it, note) and "✓ Record several as done" (tick several tasks, or all in the filter, with one date and name); the task stops being overdue and the next date counts from the day it was done; a task with a planned job closes that job as done; no record of execution counts as overdue (also in the report). Maintenance module same as Prodn-Mgt 2.12.0.

> **v0.15.1 — 14-11-2026.** Módulo FSSC igual ao da Prodn-Mgt 2.11.0 (a formação só aparece na Prodn-Mgt). Sem outras mudanças.
>
> *EN:* FSSC module synced with Prodn-Mgt 2.11.0 (training shows only in Prodn-Mgt). No other changes.

> **v0.15.0 — Release 4 (Zhax, 14-11-2026).**
> - **PIN de cada chefe de turno:** em Definições (parte protegida pelo PIN de supervisor), um chefe por turma A–D com o seu PIN. Login e logout do turno pedem o PIN; PIN errado não grava; sem PIN = grava com aviso. Fica só no telemóvel.
> - **Sem lista de operadores** no login do turno.
> - **FIFO em Silos:** por designação (cereal · cor · grau), os silos com grão pela ordem da primeira entrada desde o último vazio, com as entradas (data, lote, kg) de cada um. O n.º 1 sai primeiro; descarregar ou transferir outro silo grava um aviso.
> - **Separador Relatório (novo):** dia inteiro ou turno — recepções, descargas por linha, transferências, paragens, turnos (login / logout) e stock no logout; Excel.
> - **Sem fórmulas no ecrã** (nota da abertura, FSSC).
>
> *EN:* each shift leader's PIN (Settings, behind the supervisor PIN), asked at login and logout; no operators list; FIFO card in Silos (per designation, silos in order of first entry since last empty, with their entries; another silo out first = warning); new Report tab (whole day or shift, Excel); no formulas on screen.

> **v0.14.1 — Login do turno como na Prodn-Mgt; limpar avisos (Zhax, 14-11-2026).** No login do turno os trabalhos escolhem-se numa lista («Juntar trabalho» — cada um fica como etiqueta e retira-se com ✕; «Outro» leva texto escrito à mão). Em Definições, na parte protegida (PIN de supervisor), o cartão Avisos mostra todos os avisos e o botão «Limpar todos os avisos (n)», com nome e motivo, gravado como registo. Um aviso volta se a situação mudar; os do dia (login, envio) voltam no dia seguinte se continuarem.
>
> *EN:* shift login jobs picked from a dropdown ("Add job", chips removed with ✕, "Other" takes typed text), as in Prodn-Mgt; Settings (supervisor PIN) gets a Warnings card with "Clear all warnings (n)", name and reason, saved as a record; a warning comes back if the situation changes, daily ones (login, sending) the next day if still true.

> **v0.14.0 — Registos (release 3; Zhax, 14-11-2026).** Descarga para a linha com **SG01** além de C e D (para SG01 a bin é opcional). O separador Exportar passa a **Registos**: tudo o que foi registado no dia de produção, por categoria e hora (recepções, descargas, transferências, silos, monitorização, turno, paragens, manutenção), com a exportação e a cópia de segurança por baixo. Manutenção: Intervenções dentro de Paragens; preventiva em inglês com a app em inglês. Leituras das balanças BA01–BA04 com vírgula a cada 3 algarismos.
>
> *EN:* SG01 added as a discharge line (bin optional); the Export tab becomes Records (everything on the production day by category, export and backup below); Interventions under Stoppages; preventive list in English; BA01–BA04 readings with commas.

> **v0.13.0 — Tendência da temperatura dos silos (Zhax, 13-11-2026).** Em Monitorização, cartão «Tendência da temperatura» do mês: média diária de Topo (sensores 1–2), Meio (3–4) e Base (5–7) por silo ou de todos os silos, temperatura ambiente, silo mais quente do dia e variação desde o início do mês, com cores verde → amarelo → vermelho; Excel do mês. O registo mensal completo fica no Dropbox em /Temperature Readings/AAAA-MM_Silos-Temperature-Log.xlsx (escrito pelo pipeline, final no fim do mês; o mês seguinte começa um ficheiro novo). Inclui as mudanças da 0.12.1.
>
> *EN:* Monitoring gets the month's temperature trend (daily Top / Middle / Base per silo or all silos, ambient, hottest silo, change since the start of the month, Excel); the full monthly record is in Dropbox /Temperature Readings/AAAA-MM_Silos-Temperature-Log.xlsx (written by the pipeline, final at month end). Includes the 0.12.1 changes.

> **v0.12.1 — Tudo na língua escolhida; lista de trabalhos em Definições (Zhax, 13-11-2026).**
> - Com a app em português tudo aparece em português, e em inglês tudo em inglês: separador Turno, relatório Excel, conciliação das bins, cartões do Dropbox e mensagens da bin.
> - A lista de trabalhos do turno edita-se em Definições, na parte protegida (PIN de supervisor); cada trabalho em português e em inglês. No separador Turno só se escolhe.
> - O texto escrito à mão (outro trabalho, actividades, comentários) fica como foi escrito.
>
> *EN:* everything in the chosen language (Shift tab, Excel report, bin reconciliation, Dropbox cards, bin messages); the shift jobs list is edited in Settings behind the supervisor PIN, each job in Portuguese and English; hand-typed text stays as written.

> **v0.12.0 — Turno, avisos em vez de retenções, paragens (Zhax, 13-11-2026).**
> - **Separador Turno (novo, primeiro):** login do chefe de turno da secção de silos (operadores, trabalhos a fazer — sugeridos pela app e lista editável —, camiões esperados, estado das recepções e da alimentação, leituras iniciais das balanças BA01–BA04, comentários; o stock dos silos fica registado sozinho) e logout (estado, actividades feitas, leituras finais, quantidade por balança, balanças × registos como aviso, % do plano de envio para a moagem e dos camiões esperados, stock no fim). Relatório do turno em Excel. Aviso em todos os separadores quando o turno não tem login.
> - **Sem retenções:** uma leitura Vermelha ou a disposição «Rejeitar» são avisos; nada fica bloqueado.
> - **Descarga com stock insuficiente:** só com o silo seguinte na fila; o que faltar sai do último silo da fila e fica como aviso. Capacidade e verificação da bin passam a avisos gravados na descarga (sem «parar e perguntar»).
> - **Paragens (Manut.):** tipo (mecânica, eléctrica, processo, outra) → código Downtime Codes v3 → hora de início e de fim (duração calculada) → falha → acção, como na Prodn-Mgt.
>
> *EN:* Shift tab (silo-section login / logout, BA01–BA04 scales, editable jobs list, targets: tonnes to the mill vs plan and trucks vs expected, Excel report); no silo holds, only warnings; short-stock discharge only with the next silo queued; Prodn-Mgt-style stoppages in Maint.

> **v0.11.0 — 13-11-2026.** Depois de cada gravação (com o envio para o Dropbox ligado) a app envia também o estado dos silos para /Apps/Mill-App-Sync/silos-status.json. A Prodn-Mgt lê-o: o stock dos silos e as descargas para as bins chegam lá sem cópia à mão. Desde 14/11/2026 07:00 a descarga silo → bin regista-se só aqui («Discharge to line»).
>
> *EN:* after each save (Dropbox sending on) the app also sends the silo status to /Apps/Mill-App-Sync/silos-status.json, read by Prodn-Mgt; from 14/11/2026 07:00 silo → bin discharges are recorded only here.

> **v0.10.0 — 12-11-2026.** Preventiva: tarefa sem registo conta como em atraso. Envio diário: aviso no topo quando o telemóvel não está ligado ao envio para o Dropbox, o envio falhou ou o dia de ontem não foi enviado.
>
> *EN:* preventive tasks with no record count as overdue; a top banner warns when this phone is not connected to Dropbox sending, sending failed, or yesterday was not sent.

> **v0.9.0 — Códigos de paragem v3 (Downtime Codes v3).** Lista de 60 códigos segundo as decisões de 5, 6 e 9 de novembro de 2026, igual à Prodn-Mgt.
> - P25 (ROLL DAMAGE IN PRODUCTION) removido; os registos antigos mantêm o código guardado.
> - P24 = Processo. P16 e P19 = Outra (decisão de 9 de novembro, altera D-17). O04 = Outra («POWER FAILURE»). O11 = Outra («FEED MILL», excluída, externa). P06 = «ROLLER CHANGE».
> - P17 mantém «FUBA BIN FULL» até o ficheiro Downtime Codes v3 ser atualizado.
>
> *EN:* Downtime Codes v3, 60 codes per the 5, 6 and 9 Nov 2026 owner decisions, matching Prodn-Mgt. P25 removed; P24 Process; P16, P19 (9 Nov), O04 and O11 Other; P06 "ROLLER CHANGE"; P17 name kept until the v3 workbook is updated.
>
> **v0.8.0 (28-10-2026) — Manutenção.** Novo separador «Manut.» com:
>
> - **Turno.**
> - **Paragens:** categoria Processo / Avaria / Outra, com a mesma lista de códigos FMO da Prodn-Mgt, e duração.
> - **Intervenções:** o que foi feito, material e quem fez.
> - **Preventiva semanal:** progresso e aviso de atraso, também no topo dos outros separadores.
>   - Lista de preventiva da secção de silos: 41 tarefas.
>   - Ao planear escolhe-se da lista. A tarefa fica bloqueada até voltar a vencer, e as tarefas em atraso dão aviso.
> - **Consumíveis por turno.**
> - **Notas:** observações, requisitos e outra informação.
> - **Sensores de temperatura:** os relatórios do sistema de monitorização (Dropbox /Temperature Readings/) chegam pelo ficheiro silo-temps.json, lido com a ligação de leitura do Dropbox.
>   - Cada relatório novo conta como leitura SOP-OPS-002: Âmbar abre evento; Vermelho retém o silo.
>   - O supervisor de CQ ou o Director de Produção podem corrigir o estado, com PIN, função e motivo.
>   - Em Manutenção → Sensores ficam as avarias e as leituras suspeitas dos sensores, que se podem reconhecer.
>   - Em Silos, uma escala de temperatura do topo à base, ao lado da quantidade.
> - **Separador FSSC:** a mesma avaliação mensal FSSC 22000 da Prodn-Mgt, para a área de recepção e silos (70 requisitos). A pontuação fica separada da moagem.
> - **Reclamações de clientes:** o cliente é interno (FMO — moagem; FRA — fábrica de rações) ou externo (outra moagem). Regista-se o lote de grão, o motivo, a correcção, a acção adicional e a prevenção.
>
> Os registos vão no ficheiro diário (schema 2). Os rolos ficam só na Prodn-Mgt.
>
> *EN:* a new **Maintenance** tab: shift, stoppages (same FMO code list as Prodn-Mgt), interventions, weekly preventive jobs with overdue warnings, consumables per shift, and notes. **Temperature sensors:**
> - Monitoring-system reports arrive in silo-temps.json and count as SOP-OPS-002 readings: Amber opens an event and Red holds the silo.
> - The QC supervisor or the Production Manager can override, with the PIN.
> - Maintenance → Sensors lists sensor faults and suspect readings.
> - The Silos tab shows a top-to-base temperature scale next to the quantity.

> **v0.7.0 (26-10-2026) — envio dos registos para o Dropbox (FMIP).** Definições → "Ligar envio ao Dropbox" (app de escrita Mill-App-Sync, separada da leitura do ficheiro das bins). Depois de cada gravação, ao abrir a app e a cada 15 min, envia um ficheiro por dia de produção (07:00–07:00) para `/Apps/Mill-App-Sync/records/AAAA-MM-DD_FMO_GrainMgt.json`: lotes, movimentos dos silos, monitorização e eventos, com manifesto. Depois das 07:00 o dia terminado é fechado (reenviado; vazio se não houver registos). Registos em modo de teste vão para `/records-test/`. Estado e falhas em Definições; "Enviar agora" para repetir. / Settings → "Ligar envio ao Dropbox": daily record files to `/Apps/Mill-App-Sync/records/`, closed after 07:00.

> **v0.6.1 (24-10-2026) — novo nome: Grain-Mgt** (antes Mill-App). Novo endereço: https://ray2112.github.io/Grain-Mgt/ — reinstale a app a partir deste endereço; os registos guardados no dispositivo mantêm-se. New name **Grain-Mgt** (formerly Mill-App); reinstall from the new address; records on the device are kept.

Aplicação para telemóvel, sem servidor, para **recepção de cereal (RG-21)** e **registo de silos e lotes (RG-13)** numa moagem. Funciona sem rede depois da primeira abertura. Os dados ficam **apenas no telemóvel**.

*English version below.*

---

## Novidades na v0.6.0
- **Ligação ao Dropbox (só leitura):** Definições → "Ligar ao Dropbox", uma vez por telemóvel. A app lê o `bins-status.json` que a Prodn-Mgt escreve em `/Apps/Mill-CD/`; nunca escreve no Dropbox.
- **Verificação na descarga para a bin:** ao escolher a bin, a app confirma que o ficheiro tem menos de 2 h e que o silo tem o mesmo cereal, cor e grau do que já está na bin neste ciclo, e que há espaço. Qualquer diferença: parar e perguntar ao chefe de turno (com confirmação registada na descarga).
- **Conciliação das bins** (separador Silos): descargas registadas aqui para cada bin comparadas com a receção na Prodn-Mgt, silo a silo, desde o último vazio da bin. Tolerância 0 kg. Descargas mais recentes do que o ficheiro aparecem como "ainda não contam".
- Bins sem capacidade definida na Prodn-Mgt já não invalidam o ficheiro (só não há verificação de espaço).

## Novidades na v0.4.2
- **Capacidade da bin (kg) fixa no código** (S01–S12: 6 000 000 kg; S13–S21: 3 000 000 kg). O campo nas Definições é só de leitura. Não se pode gravar quantidade negativa nem acima da capacidade (entrada, descarga, transferência).
- **Alarmes nos silos:** CHEIO quando atinge a capacidade; VAZIO quando fica a zero depois de ter tido grão. Um silo que nunca recebeu grão não mostra alarme.
- **Quantidade inicial por silo:** botão "Quantidade inicial" no cartão do silo, uma vez por silo, com o grão existente antes de começar a registar.
- **Quantidade do silo** = inicial + entradas (recepção) + transferências recebidas − descargas − transferências enviadas. Entradas de recepção contam como entradas; confirmar se a regra deve ser só esta.
- **Entrada:** seletor "Silo de carga" logo abaixo da quantidade líquida. Silos de outro cereal, cor, cheios ou retidos ficam desativados; o grau é verificado ao decidir.
- **Descarga para a linha:** obrigatório escolher a **Linha (C ou D)** e a **Bin de milho sujo (B01, B02, B03 ou B04)**. Os silos com grão aparecem como botões a tocar para selecionar; a quantidade reparte-se pela ordem de seleção e avisa se não chegar.
- **Monitorização:** o contador "silos com ronda feita" mostra 0/0 quando não há silos com grão; a app diz isso explicitamente.
- **Quantidades em kg inteiros** (arredondadas à entrada).

## Novidades na v0.4.0
- **Turnos iguais à app de CQ:** D = 07:00–19:00 e N = 19:00–07:00. O turno N das 00:00–07:00 pertence ao dia anterior. O campo de horas de início deixa de ser editável (secção protegida).
- **Turma (A–D)** deduzida da data e hora pela rotação de 8 turnos (ancora 14-10-2026 07:00 = C); não se escolhe. Cada registo novo guarda a turma e o turno (`2026-10-14/D` ou `/N`). Turnos fixos D 07:00–19:00 e N 19:00–07:00.
- **Todas as quantidades em kg:** capacidades dos silos em kg (S01–S12: 6 000 000 kg; S13–S21: 3 000 000 kg). A função de toneladas foi retirada.
- Cópia de segurança de produção: os silos passam de S1–S4 para S01–S04 (ficheiro `…_S01-kg.json`). Ao restaurar, a app acrescenta S05–S21 do mestre.

## Novidades na v0.3.0
- **Códigos de lote provisórios:** um lote novo recebe `REC-AAMMDD-P<dispositivo>-NN` (ex.: `REC-261014-P3F9A1C-01`). O código é único entre telemóveis, sem servidor. Quando houver numeração central, o código passa a `REC-AAMMDD-NN` e o provisório fica guardado. As referências internas usam o identificador UUID, por isso não mudam.
- **Versão do mestre de silos** (`2026-10-14.1`) gravada em cada registo novo. Ao restaurar uma cópia, a aplicação mostra quantos registos são de outra versão ou não têm versão.
- **Ordem dos lotes** determinística: data, hora e depois código (antes, lotes com a mesma data e hora ficavam numa ordem indefinida).
- Lotes antigos mantêm o código REC-AAMMDD-NN (estado "legacy").

## Novidades na v0.2.0
- **Cereal:** milho, trigo ou arroz. O milho exige a cor (Amarelo / Branco).
- **Classificação automática (SOP-OPS-001 Rev 1.0, §7):** humidade, matérias estranhas, grãos partidos, grãos doentes/com bolor e peso específico → Grau 1, Grau 2, Fora de grau ou Rejeitar. Gordura é registada mas não classifica. Odor anormal ou infestação → retido até decisão do CQ. Valores entre graus → grau inferior.
- **Silos designados** (cereal, cor, grau) e com capacidade. A aplicação mostra os silos livres para o grau do lote; um lote maior do que o espaço livre reparte-se pelos silos escolhidos, por ordem. Silo cheio não recebe. Amarelo e Branco nunca se misturam.
- **PIN do supervisor** para: alterar limites e silos, aceitar fora de grau, usar silo de grau diferente (com nome e motivo registados) e restaurar cópias. Rejeitar não tem excepção.
- **Descarga** por ordem de silos (esvazia o 1.º, depois o seguinte); bloqueada se não houver grão suficiente. Transferências verificam stock, espaço e grau.
- **Monitorização da armazenagem (SOP-OPS-002 Rev 0.1):** estado de cada silo Verde / Verde-vigiar / Âmbar / Laranja / Vermelho / Emergência pelo pior parâmetro (humidade, temperatura por ponto, ΔT, odor/visual, insectos). Ronda em cada turno (07–19 e 19–07; 2 por turno em Âmbar), inspecção semanal do CQ, tratamentos, eventos com causa obrigatória, silo Vermelho retido até disposição escrita do CQ (com PIN), revisão de idade de armazenagem. Excel com Anexo A e Anexo B.
- **Prioridade (humidade):** milho com 14,01–15,00 % e os restantes parâmetros dentro do Grau 1/2 vai para silos designados "Prioridade", com autorização (SOP-OPS-001 passo 5).
- Correcções: "30.000" kg lido como 30 000 kg; números inválidos assinalados; lotes nunca sobrescritos; cópia automática antes de restaurar; ficheiros de cópia validados; aviso de cópia de segurança com mais de 7 dias; pesquisa de lotes.
- **Nota:** as colunas do RG-21 exportado seguem o SOP e já não coincidem com o modelo RG-21 do kit.

## O que faz
- **Recepção:** novo lote com código automático `REC-AAMMDD-NN`, análises (humidade, impurezas, insectos, odor, aflatoxinas, DON, fumonisinas) e decisão automática ACEITAR / RETER / REJEITAR com o motivo.
  - A decisão final pode ser diferente da automática, mas exige motivo.
  - Os lotes retidos podem ser decididos mais tarde, também com motivo.
- **Silos:** entrada automática quando um lote é aceite; quantidade inicial (uma vez por silo); descarga para a linha C ou D com bin de milho sujo B01–B04; transferência entre silos/células; marcação de silo vazio. Mostra os lotes presentes desde o último esvaziamento (regra conservadora do PR-12) e a quantidade estimada.
- **Exportar:** Excel com as folhas RG-21 e RG-13, nas mesmas colunas do kit.
- **Cópia de segurança:** guardar e restaurar em ficheiro `.json`.
- **Definições:** nome da moagem, silos e capacidades, fornecedores e limites de aceitação por cereal. A aplicação **não traz limites pré-definidos**: a empresa define-os (PR-24).
- **Idiomas:** português (ortografia anterior ao AO90) e inglês.

## Publicar no GitHub Pages (sem programar)
1. Crie uma conta gratuita em github.com.
2. **New repository** → nome, por exemplo `moagem-app` → **Public** → **Create repository**.
   - Repositórios privados podem exigir um plano pago para o Pages: confirme nas condições actuais do GitHub.
3. **Add file → Upload files**: arraste **todo o conteúdo** desta pasta (ficheiros e pastas `css`, `js`, `vendor`, `icons`) → **Commit changes**.
4. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: main / (root) → Save**.
5. Ao fim de alguns minutos o endereço aparece na mesma página, por exemplo `https://<utilizador>.github.io/moagem-app/`.

Alternativas: Cloudflare Pages ou Netlify (arrastar a pasta). Qualquer alojamento de ficheiros estáticos com **HTTPS** serve: o modo sem rede exige HTTPS.

## Instalar no telemóvel
Abra o endereço no Chrome (Android) → menu ⋮ → **Adicionar ao ecrã principal** (ou **Instalar aplicação**). Abra-a uma vez com rede; depois funciona sem rede.

## Publicar uma nova versão
Altere `const CACHE = 'moagem-v0.4.2-a'` em `sw.js` (por exemplo para `v0.4.3-a`) e carregue os ficheiros alterados. Os telemóveis actualizam na próxima abertura com rede.

## Limitações conhecidas (Fase A)
- **Um telemóvel = uma base de dados.** Não há sincronização entre telemóveis nem cópia automática. Se o telemóvel se perder, perdem-se os dados posteriores à última cópia de segurança.
- **Os lotes gravados não se apagam nem se editam.** Foi propositado: é um registo de auditoria. Os erros corrigem-se com uma nota ou com a decisão de um lote retido. Uma função de correcção com histórico fica para a próxima versão.
- A quantidade nos silos é uma **estimativa** (entradas − saídas registadas).
- O simulacro de recolha, os ímanes/crivos e o lote de produção completo são as próximas etapas.
- A data e a hora vêm do relógio do telemóvel.

## Terceiros
`vendor/xlsx.mini.min.js`: SheetJS Community Edition 0.18.5, licença Apache 2.0 (`vendor/xlsx-LICENSE.txt`). Usado apenas para **criar** ficheiros Excel; a aplicação não abre ficheiros Excel de terceiros.

---

# Mill — Records (v0.6.0, Step A) — English

A serverless phone app for **grain intake (RG-21)** and **silo and lot records (RG-13)**. It works offline after the first load. Data stays **on the phone only**.

## New in v0.6.0
- **Dropbox link (read-only):** Settings → "Ligar ao Dropbox", once per phone. The app reads the `bins-status.json` that Prodn-Mgt writes to `/Apps/Mill-CD/`; it never writes to Dropbox.
- **Check on discharge to a bin:** when a bin is chosen, the app checks the file is under 2 h old, the silo has the same cereal, colour and grade as what is already in the bin this cycle, and there is space. Any difference: stop and ask the shift lead (confirmation is recorded on the discharge).
- **Bin reconciliation** (Silos tab): discharges recorded here for each bin compared with the receipt in Prodn-Mgt, silo by silo, since the bin was last emptied. Tolerance 0 kg. Discharges newer than the file show as "not counted yet".
- Bins with no capacity set in Prodn-Mgt no longer make the file invalid (only the space check is skipped).

## New in v0.4.2
- **Bin capacity (kg) fixed in the code** (S01–S12: 6,000,000 kg; S13–S21: 3,000,000 kg). The field in Settings is read-only. Negative quantities and quantities above capacity cannot be saved (intake, discharge, transfer).
- **Silo alarms:** FULL when the capacity is reached; EMPTY when it drops to zero after the silo has held grain. A silo that has never held grain shows no alarm.
- **Initial quantity per silo:** an "Initial quantity" button on the silo card, once per silo, for the grain already in it before recording starts.
- **Silo quantity** = initial + intakes + transfers in − discharges − transfers out. Intake lots count as inflows; confirm whether this rule should be the only one.
- **Intake:** a "Loading silo" selector right under the net quantity. Silos with another cereal or colour, full or held silos are disabled; the grade is checked when the decision is made.
- **Discharge to line:** the **Line (C or D)** and the **Dirty maize bin (B01, B02, B03 or B04)** are required. Silos with grain appear as tap buttons; the quantity is split in selection order and a warning shows if there is not enough.
- **Monitoring:** the "silos with round done" counter shows 0/0 when no silo has grain; the app says so explicitly.
- **Whole kg quantities** (rounded on entry).

## New in v0.4.0
- **Shifts same as the QC app:** D = 07:00–19:00 and N = 19:00–07:00. The N shift for 00:00–07:00 belongs to the previous day. The shift start field is no longer editable (protected section).
- **Crew (A–D)** derived from date and time by the 8-slot rotation (anchor 2026-10-14 07:00 = C); not chosen. Every new record stores crew and shift (`2026-10-14/D` or `/N`). Fixed shifts D 07:00–19:00 and N 19:00–07:00.
- **All quantities in kg:** silo capacities in kg (S01–S12: 6,000,000 kg; S13–S21: 3,000,000 kg). The tonnes function was removed.
- Production backup: silos change from S1–S4 to S01–S04 (file `…_S01-kg.json`). On restore the app adds S05–S21 from the master.

## New in v0.3.0
- **Provisional lot codes:** a new lot gets `REC-AAMMDD-P<device>-NN` (e.g. `REC-261014-P3F9A1C-01`), unique across phones without a server. When central numbering exists the code becomes `REC-AAMMDD-NN` and the provisional code is kept. Internal references use the UUID, so they do not change.
- **Silo master version** (`2026-10-14.1`) stored on each new record. On restore the app shows how many records are from another master version or have none.
- **Deterministic lot order:** date, time, then code (lots with the same date and time previously had an undefined order).
- Existing lots keep their REC-AAMMDD-NN code (state "legacy").

## New in v0.2.0
- Grain dropdown (maize, wheat, rice); maize colour (Amarelo/Branco) required.
- Automatic grading from SOP-OPS-001 Rev 1.0 §7 (Grade 1, Grade 2, Off-grade, Reject). Fat is recorded, not graded. Abnormal odour or infestation → held for QC.
- Silos have a fixed grain, colour, grade and capacity. Full silos can't be loaded; large loads split across silos in order.
- Supervisor PIN for limits/silos, off-grade acceptance, different-grade silos and restores.
- Discharge across silos in order; blocked when stock is short.
- Storage monitoring (SOP-OPS-002 Rev 0.1): per-silo status from the worst parameter; shift rounds per temperature point with ΔT; weekly QC moisture/insects; treatments; events that close only with a cause; Red silos held until a QC written disposition (PIN); storage-age review; Annex A/B in the Excel export.
- Priority (moisture) designation for 14.01–15.00% maize that is otherwise Grade 1/2.
- Fixes: thousands separators, no silent overwrites, safety copy before restore, backup validation, backup reminder, lot search.
- Note: the exported RG-21 columns now follow the SOP, not the kit's RG-21 template.

## Features
- **Intake:** auto lot code, tests, and an automatic ACCEPT / HOLD / REJECT decision with the reasons.
  - A final decision that differs from the automatic one needs a reason.
  - Held lots can be decided later.
- **Silos:**
  - Each accepted lot is entered into its silo automatically.
  - Initial quantity (once per silo), discharge to line C or D with dirty-maize bin B01–B04, transfers between silos, and marking a silo as emptied.
  - Shows the lots present since the silo was last emptied, plus an estimated quantity.
- **Export:** Excel with the RG-21 and RG-13 sheets, using the kit's columns.
- **Backup:** save and restore a `.json` file.
- **Settings:** mill name, silos, suppliers and acceptance limits. No preset limits are included.
- **Languages:** Portuguese and English.

## Publish on GitHub Pages
Create a free GitHub account, then follow these steps:
1. Create a new **public** repository.
   - Private-repo Pages may need a paid plan; check GitHub's current terms.
2. **Add file → Upload files**: upload everything in this folder, then commit.
3. **Settings → Pages**: choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a few minutes the URL appears on the same page.

Any static host with **HTTPS** also works (Cloudflare Pages, Netlify). Offline mode requires HTTPS.

## Install on a phone
Open the URL in Chrome → ⋮ menu → **Add to Home screen**. Open it once with signal; after that it works offline.

## Releasing an update
Change the version in `const CACHE` in `sw.js` (for example `moagem-v0.4.3-a`), then upload the changed files.

## Known limitations
- **One phone = one database:** no sync and no automatic backup.
- **Saved lots can't be edited or deleted:** this is deliberate, to keep an audit trail.
- **Silo quantities are estimates:** recorded inflows minus outflows.
- **Not built yet:** mock recall, magnets/sieves and full production lots are the next steps.

## Third-party code
SheetJS Community Edition 0.18.5 (Apache 2.0). It is used only to **write** Excel files.
