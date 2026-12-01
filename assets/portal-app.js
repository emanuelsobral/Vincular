(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (v) => !v ? '' : new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(v));
  const main = $('#principal');
  const dialog = $('#dialog');
  const modal = $('#modal');
  const roleLabel = $('#portal-role-label');
  const Identity = window.VincularIdentity;

  const state = {
    session: null,
    data: null,
    tab: 'materiais',
    inviteToken: null,
  };

  function notify(msg) {
    const el = $('#notice');
    el.textContent = msg;
    clearTimeout(notify.t);
    notify.t = setTimeout(() => { el.textContent = ''; }, 3600);
  }

  function openModal(title, html) {
    modal.innerHTML = `<div class="modal-heading"><h2 id="modal-heading" tabindex="-1">${esc(title)}</h2><button class="icon-btn close" type="button" data-close aria-label="Fechar">✕</button></div>${html}`;
    if (!dialog.open) dialog.showModal();
    $('#modal-heading')?.focus({ preventScroll: true });
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      credentials: 'same-origin',
      ...opts,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Não foi possível concluir a operação.');
    return payload;
  }

  async function uploadToB2(file, patientId) {
    if (file.size > 15 * 1024 * 1024) throw new Error('O arquivo deve ter no máximo 15 MB.');
    const contentType = file.type || 'application/octet-stream';
    const { attachmentId, uploadUrl } = await api('/api/portal/files', {
      method: 'POST',
      body: JSON.stringify({
        fileName: file.name,
        contentType,
        sizeBytes: file.size,
        patientId,
      }),
    });
    const put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    });
    if (!put.ok) throw new Error('Falha ao enviar o arquivo para o armazenamento seguro.');
    return attachmentId;
  }

  async function downloadFromB2(attachmentId) {
    const { downloadUrl } = await api('/api/portal/files/' + encodeURIComponent(attachmentId));
    window.open(downloadUrl, '_blank', 'noopener,noreferrer');
  }

  function renderAuth(mode = 'login', message = '') {
    roleLabel.textContent = 'Acesso reservado';
    if (mode === 'invite') {
      main.innerHTML = `<div class="wrap page"><div class="entry">
        <div class="kicker">Convite da Vincular</div>
        <h1>Crie sua senha</h1>
        <p>Escolha uma senha segura para acessar seus materiais e tarefas com Danielle Faria.</p>
        <form class="forms" id="invite-form">
          <label>Nova senha (mínimo 8 caracteres)<input type="password" name="password" minlength="8" required autocomplete="new-password"></label>
          <label>Confirmar senha<input type="password" name="confirm" minlength="8" required autocomplete="new-password"></label>
          <p class="error" role="alert"></p>
          <button class="btn" type="submit">Ativar meu acesso</button>
        </form>
      </div></div>`;
      return;
    }
    main.innerHTML = `<div class="wrap page"><div class="entry">
      <div class="kicker">Vincular · Acesso seguro</div>
      <h1>Entrar na área reservada</h1>
      <p>Use o e-mail convidado por Danielle e sua senha pessoal.</p>
      ${message ? `<p class="meta">${esc(message)}</p>` : ''}
      <form class="forms" id="login-form">
        <label>E-mail<input type="email" name="email" required autocomplete="email"></label>
        <label>Senha<input type="password" name="password" required autocomplete="current-password"></label>
        <p class="error" role="alert"></p>
        <div class="cover-ops">
          <button class="btn" type="submit">Entrar</button>
          <button class="btn outline" type="button" id="recover-btn">Esqueci minha senha</button>
        </div>
      </form>
    </div></div>`;
  }

  function patientName(id) {
    return state.data?.patients?.find((p) => p.id === id)?.name || 'Paciente';
  }

  function renderPortal() {
    const { session, data } = state;
    const isAdmin = session.isAdmin;
    roleLabel.textContent = isAdmin ? 'Painel da Danielle' : `Área do paciente · ${session.patient?.roleLabel || 'Paciente'}`;

    const tabs = isAdmin
      ? [['materiais', 'Materiais'], ['tarefas', 'Tarefas'], ['devolucoes', 'Devoluções'], ['pacientes', 'Pacientes']]
      : [['materiais', 'Meus materiais'], ['tarefas', 'Minhas tarefas']];
    if (!tabs.some(([k]) => k === state.tab)) state.tab = tabs[0][0];

    let body = '';
    if (state.tab === 'materiais') {
      const list = (data.materials || []).filter((m) => !m.archived);
      body += `<h2 class="work-title">${isAdmin ? 'Materiais compartilhados' : 'Meus materiais'}</h2>`;
      body += `<p class="work-desc">${isAdmin ? 'Envie PDFs, imagens ou links para um paciente específico.' : 'Arquivos e leituras que Danielle compartilhou com você.'}</p>`;
      if (isAdmin) body += `<button class="btn" type="button" data-open="new-material">Compartilhar material</button>`;
      body += list.length
        ? list.map((m) => {
            const meta = (isAdmin ? patientName(m.patient_id) + ' · ' : '') + m.kind + ' · ' + fmtDate(m.created_at);
            const btn = m.attachment_id
              ? `<button class="btn outline" type="button" data-download="${esc(m.attachment_id)}">Baixar ${esc(m.file_name || 'anexo')}</button>`
              : m.external_link
              ? `<a class="btn outline" href="${esc(m.external_link)}" target="_blank" rel="noopener noreferrer">Abrir link</a>`
              : '';
            const arch = isAdmin ? `<button class="under" type="button" data-archive="material" data-id="${esc(m.id)}">Arquivar</button>` : '';
            return `<div class="item"><div><span class="type">${esc(meta)}</span><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p>${arch}</div>${btn}</div>`;
          }).join('')
        : `<p class="empty">Nenhum material disponível ainda.</p>`;
    }

    if (state.tab === 'tarefas') {
      const list = (data.tasks || []).filter((t) => !t.archived);
      body += `<h2 class="work-title">${isAdmin ? 'Tarefas enviadas' : 'Minhas tarefas'}</h2>`;
      body += `<p class="work-desc">${isAdmin ? 'Proponha atividades e acompanhe as entregas.' : 'Abra uma tarefa para responder em texto, link ou PDF.'}</p>`;
      if (isAdmin) body += `<button class="btn" type="button" data-open="new-task">Criar tarefa</button>`;
      body += list.length
        ? list.map((t) => {
            const status = !t.reply_sent_at ? 'Aguardando resposta' : t.reviewed_at ? 'Revisada por Danielle' : 'Aguardando revisão';
            const meta = (isAdmin ? patientName(t.patient_id) + ' · ' : '') + status;
            const taskFile = t.attachment_id
              ? `<p><button class="under" type="button" data-download="${esc(t.attachment_id)}">Baixar anexo da tarefa (${esc(t.task_file_name || 'arquivo')})</button></p>`
              : '';
            const act = isAdmin
              ? (t.reply_sent_at ? `<button class="btn outline" type="button" data-view-task="${esc(t.id)}">Ver entrega</button>` : `<button class="under" type="button" data-archive="task" data-id="${esc(t.id)}">Arquivar</button>`)
              : `<button class="btn outline" type="button" data-reply-task="${esc(t.id)}">${t.reply_sent_at ? 'Ver / atualizar entrega' : 'Responder'}</button>`;
            return `<div class="item"><div><span class="type">${esc(meta)}</span><h3>${esc(t.title)}</h3><p>${esc(t.body)}</p>${taskFile}</div>${act}</div>`;
          }).join('')
        : `<p class="empty">Nenhuma tarefa disponível ainda.</p>`;
    }

    if (isAdmin && state.tab === 'devolucoes') {
      const delivered = (data.tasks || []).filter((t) => !t.archived && t.reply_sent_at);
      body += `<h2 class="work-title">Devoluções</h2><p class="work-desc">Respostas enviadas pelos pacientes.</p>`;
      body += delivered.length
        ? delivered.map((t) => {
            const status = t.reviewed_at ? 'Revisada em ' + fmtDate(t.reviewed_at) : 'Para revisar';
            return `<div class="item"><div><span class="type">${esc(patientName(t.patient_id))} · ${esc(status)}</span><h3>${esc(t.title)}</h3><p>Entregue em ${esc(fmtDate(t.reply_sent_at))}</p></div><button class="btn outline" type="button" data-view-task="${esc(t.id)}">${t.reviewed_at ? 'Ver devolução' : 'Revisar'}</button></div>`;
          }).join('')
        : `<p class="empty">As respostas às tarefas aparecerão aqui.</p>`;
    }

    if (isAdmin && state.tab === 'pacientes') {
      const patients = data.patients || [];
      body += `<h2 class="work-title">Pacientes</h2><p class="work-desc">Cadastre pacientes e envie o convite por e-mail para que criem a própria senha.</p>`;
      body += `<button class="btn" type="button" data-open="new-patient">Cadastrar e convidar paciente</button>`;
      body += patients.length
        ? patients.map((p) => {
            const status = !p.active ? 'Desativado' : p.registered ? 'Ativo' : 'Convite pendente';
            return `<div class="item"><div><span class="type">${esc(p.role_label)} · ${esc(status)}</span><h3>${esc(p.name)}</h3><p>${esc(p.email)}</p></div><button class="btn outline" type="button" data-toggle-patient="${esc(p.id)}" data-next="${p.active ? 'false' : 'true'}">${p.active ? 'Desativar' : 'Reativar'}</button></div>`;
          }).join('')
        : `<p class="empty">Nenhum paciente cadastrado ainda.</p>`;
    }

    const nav = tabs.map(([k, label]) => `<button type="button" class="side-btn" data-tab="${k}" ${k === state.tab ? 'aria-current="page"' : ''}>${esc(label)}</button>`).join('');
    main.innerHTML = `<div class="wrap page">
      <div class="page-head">
        <div class="kicker">${esc(isAdmin ? 'Vincular · Espaço profissional' : 'Área do paciente')}</div>
        <h1>${esc(isAdmin ? 'Painel da Danielle' : session.patient?.name || session.email)}</h1>
        <button class="under" type="button" id="logout-btn">Sair (${esc(session.email)})</button>
      </div>
      <div class="workspace">
        <nav class="side" aria-label="Navegação do portal"><span class="meta">Navegação</span>${nav}</nav>
        <section>${body}</section>
      </div>
    </div>`;
  }

  async function loadPortalData() {
    state.session = await api('/api/portal/me');
    if (!state.session.authenticated) {
      renderAuth('login');
      return;
    }
    if (!state.session.isAdmin && !state.session.patient) {
      main.innerHTML = `<div class="wrap page"><div class="entry"><h1>Acesso pendente</h1><p>Seu e-mail (${esc(state.session.email)}) ainda não está vinculado a um perfil ativo. Fale com Danielle.</p><button class="btn outline" type="button" id="logout-btn">Sair</button></div></div>`;
      return;
    }
    state.data = await api('/api/portal/data');
    renderPortal();
  }

  async function boot() {
    try {
      if (Identity?.handleAuthCallback) {
        const cb = await Identity.handleAuthCallback().catch(() => null);
        if (cb?.type === 'invite' && cb.token) {
          state.inviteToken = cb.token;
          renderAuth('invite');
          return;
        }
      }
      await loadPortalData();
    } catch (err) {
      renderAuth('login', err.message);
    }
  }

  function patientSelectOptions() {
    const active = (state.data?.patients || []).filter((p) => p.active);
    return active.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.email)})</option>`).join('');
  }

  document.addEventListener('click', async (e) => {
    if (e.target.closest('[data-close]')) { dialog.close(); return; }

    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { state.tab = tabBtn.dataset.tab; renderPortal(); return; }

    if (e.target.id === 'logout-btn') {
      await Identity.logout().catch(() => {});
      state.session = null; state.data = null;
      renderAuth('login', 'Você saiu com segurança.');
      return;
    }

    if (e.target.id === 'recover-btn') {
      const email = $('#login-form [name="email"]')?.value.trim();
      if (!email) { notify('Digite seu e-mail acima primeiro.'); return; }
      try {
        await Identity.recoverPassword(email);
        notify('Se o e-mail existir, enviamos o link de redefinição.');
      } catch (err) { notify(err.message); }
      return;
    }

    const dl = e.target.closest('[data-download]');
    if (dl) {
      try { await downloadFromB2(dl.dataset.download); } catch (err) { notify(err.message); }
      return;
    }

    const open = e.target.closest('[data-open]')?.dataset.open;
    if (open === 'new-patient') {
      openModal('Cadastrar paciente', `<form class="forms" id="new-patient-form">
        <label>Nome completo<input name="name" required maxlength="120"></label>
        <label>E-mail<input type="email" name="email" required></label>
        <label>Tipo de perfil<input name="roleLabel" value="Paciente adulto" maxlength="60"></label>
        <label><input type="checkbox" name="sendInvite" checked> Enviar convite por e-mail para criar senha</label>
        <p class="error" role="alert"></p>
        <button class="btn" type="submit">Salvar e convidar</button>
      </form>`);
      return;
    }

    if (open === 'new-material') {
      if (!patientSelectOptions()) { notify('Cadastre um paciente primeiro.'); return; }
      openModal('Compartilhar material', `<form class="forms" id="new-material-form">
        <label>Destinatário<select name="patientId" required>${patientSelectOptions()}</select></label>
        <label>Título<input name="title" required maxlength="140"></label>
        <label>Orientação<textarea name="body" rows="4" required maxlength="2000"></textarea></label>
        <label>Arquivo (PDF, imagem, DOCX — máx. 15 MB)<input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"></label>
        <label>Ou link externo (HTTPS)<input type="url" name="externalLink" placeholder="https://..."></label>
        <p class="error" role="alert"></p>
        <button class="btn" type="submit">Enviar material</button>
      </form>`);
      return;
    }

    if (open === 'new-task') {
      if (!patientSelectOptions()) { notify('Cadastre um paciente primeiro.'); return; }
      openModal('Criar tarefa', `<form class="forms" id="new-task-form">
        <label>Destinatário<select name="patientId" required>${patientSelectOptions()}</select></label>
        <label>Título da tarefa<input name="title" required maxlength="140"></label>
        <label>Orientação<textarea name="body" rows="4" required maxlength="2500"></textarea></label>
        <label>Anexo opcional (PDF/imagem — máx. 15 MB)<input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"></label>
        <p class="error" role="alert"></p>
        <button class="btn" type="submit">Enviar tarefa</button>
      </form>`);
      return;
    }

    const replyBtn = e.target.closest('[data-reply-task]');
    if (replyBtn) {
      const t = state.data.tasks.find((x) => x.id === replyBtn.dataset.replyTask);
      if (!t) return;
      openModal(t.title, `<p>${esc(t.body)}</p><form class="forms" id="reply-task-form" data-task-id="${esc(t.id)}">
        <label>Como responder<select name="method">
          <option value="text" ${t.reply_method === 'text' ? 'selected' : ''}>Escrever resposta</option>
          <option value="file" ${t.reply_method === 'file' ? 'selected' : ''}>Enviar arquivo / PDF (máx. 15 MB)</option>
          <option value="drive" ${t.reply_method === 'drive' ? 'selected' : ''}>Link externo (HTTPS)</option>
        </select></label>
        <label>Resposta escrita<textarea name="text" rows="5" maxlength="5000">${esc(t.reply_text || '')}</textarea></label>
        <label>Arquivo (PDF, foto, DOCX)<input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.doc,.docx"></label>
        <label>Link HTTPS<input type="url" name="link" value="${esc(t.reply_link || '')}" placeholder="https://..."></label>
        <p class="error" role="alert"></p>
        <button class="btn" type="submit">Entregar resposta</button>
      </form>`);
      return;
    }

    const viewBtn = e.target.closest('[data-view-task]');
    if (viewBtn) {
      const t = state.data.tasks.find((x) => x.id === viewBtn.dataset.viewTask);
      if (!t) return;
      const content = t.reply_method === 'text'
        ? `<p class="reply-text">${esc(t.reply_text)}</p>`
        : t.reply_method === 'drive'
        ? `<p><a class="under" href="${esc(t.reply_link)}" target="_blank" rel="noopener noreferrer">Abrir link enviado</a></p>`
        : t.reply_attachment_id
        ? `<p><button class="btn outline" type="button" data-download="${esc(t.reply_attachment_id)}">Baixar ${esc(t.reply_file_name || 'anexo')}</button></p>`
        : '<p>Sem conteúdo anexado.</p>';
      const reviewBtn = !t.reviewed_at
        ? `<button class="btn" type="button" data-mark-reviewed="${esc(t.id)}">Marcar como revisada</button>`
        : `<p class="meta">Revisada em ${esc(fmtDate(t.reviewed_at))}</p>`;
      openModal(t.title, `<p class="meta">${esc(patientName(t.patient_id))} · Entregue em ${esc(fmtDate(t.reply_sent_at))}</p>${content}${reviewBtn}`);
      return;
    }

    const markBtn = e.target.closest('[data-mark-reviewed]');
    if (markBtn) {
      try {
        await api('/api/portal/data', { method: 'PATCH', body: JSON.stringify({ action: 'mark-reviewed', id: markBtn.dataset.markReviewed }) });
        dialog.close(); notify('Devolução marcada como revisada.'); await loadPortalData();
      } catch (err) { notify(err.message); }
      return;
    }

    const archBtn = e.target.closest('[data-archive]');
    if (archBtn) {
      try {
        await api('/api/portal/data', { method: 'PATCH', body: JSON.stringify({ action: 'archive', kind: archBtn.dataset.archive, id: archBtn.dataset.id, archived: true }) });
        notify('Registro arquivado.'); await loadPortalData();
      } catch (err) { notify(err.message); }
      return;
    }

    const togBtn = e.target.closest('[data-toggle-patient]');
    if (togBtn) {
      try {
        await api('/api/portal/patients', { method: 'PATCH', body: JSON.stringify({ id: togBtn.dataset.togglePatient, active: togBtn.dataset.next === 'true' }) });
        notify('Acesso do paciente atualizado.'); await loadPortalData();
      } catch (err) { notify(err.message); }
    }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    e.preventDefault();
    const errEl = f.querySelector('.error');
    if (errEl) errEl.textContent = '';
    const d = new FormData(f);

    try {
      if (f.id === 'login-form') {
        await Identity.login(String(d.get('email')).trim(), String(d.get('password')));
        await loadPortalData();
        return;
      }
      if (f.id === 'invite-form') {
        const pw = String(d.get('password'));
        if (pw !== String(d.get('confirm'))) throw new Error('As senhas não coincidem.');
        await Identity.acceptInvite(state.inviteToken, pw);
        state.inviteToken = null;
        history.replaceState(null, '', '/portal/');
        await loadPortalData();
        notify('Senha criada! Bem-vindo(a) à Vincular.');
        return;
      }
      if (f.id === 'new-patient-form') {
        const res = await api('/api/portal/patients', {
          method: 'POST',
          body: JSON.stringify({
            name: d.get('name'),
            email: d.get('email'),
            roleLabel: d.get('roleLabel'),
            sendInvite: d.get('sendInvite') === 'on',
          }),
        });
        dialog.close();
        notify(res.inviteWarning || (res.invited ? 'Paciente cadastrado e convite enviado!' : 'Paciente cadastrado.'));
        await loadPortalData();
        return;
      }
      if (f.id === 'new-material-form') {
        const patientId = String(d.get('patientId'));
        const file = d.get('file');
        let attachmentId = null;
        if (file && file.size > 0) attachmentId = await uploadToB2(file, patientId);
        const externalLink = String(d.get('externalLink') || '').trim() || null;
        const kind = attachmentId ? 'Arquivo' : externalLink ? 'Link' : 'Arquivo';
        await api('/api/portal/data', {
          method: 'POST',
          body: JSON.stringify({ action: 'create-material', patientId, kind, title: d.get('title'), body: d.get('body'), externalLink, attachmentId }),
        });
        dialog.close(); notify('Material compartilhado!'); await loadPortalData();
        return;
      }
      if (f.id === 'new-task-form') {
        const patientId = String(d.get('patientId'));
        const file = d.get('file');
        let attachmentId = null;
        if (file && file.size > 0) attachmentId = await uploadToB2(file, patientId);
        await api('/api/portal/data', {
          method: 'POST',
          body: JSON.stringify({ action: 'create-task', patientId, title: d.get('title'), body: d.get('body'), attachmentId }),
        });
        dialog.close(); notify('Tarefa criada!'); await loadPortalData();
        return;
      }
      if (f.id === 'reply-task-form') {
        const method = String(d.get('method'));
        let attachmentId = null;
        if (method === 'file') {
          const file = d.get('file');
          if (!file || file.size === 0) throw new Error('Selecione um arquivo para enviar.');
          attachmentId = await uploadToB2(file, state.session.patient?.id || '');
        }
        await api('/api/portal/data', {
          method: 'POST',
          body: JSON.stringify({
            action: 'submit-reply',
            taskId: f.dataset.taskId,
            method,
            text: d.get('text'),
            link: d.get('link'),
            attachmentId,
          }),
        });
        dialog.close(); notify('Resposta entregue a Danielle!'); await loadPortalData();
      }
    } catch (err) {
      if (errEl) errEl.textContent = err.message;
      else notify(err.message);
    }
  });

  boot();
})();
