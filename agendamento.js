/**
 * SISTEMA ESCOLAR - MÓDULO AGENDAMENTO EM FORMATO DE PLANILHA
 * Colunas: Aula 1, Aula 2, Aula 3, Aula 4, Aula 5, Aula 6
 * Linhas: Carrinho 1, Carrinho 2, Carrinho 3, Carrinho 4, Sala 1, Sala 4
 * Ao clicar na célula: permite preencher Nome do professor, Turma, Data e Observação.
 * Mostra o professor dentro da célula após salvar.
 * Prevenção rigorosa: não permite dois agendamentos no mesmo material e aula na mesma data.
 */

const AgendamentoModule = {
  recursos: [],
  salas: [],
  agendamentos: [],
  currentDate: getTodayIsoDate(0),
  activeBookingId: null,

  async init() {
    this.recursos = await SupabaseService.getRecursos();
    this.salas = await SupabaseService.getSalas();
    this.agendamentos = await SupabaseService.getAgendamentos();
    this.populateTurmaSelect();
    this.populateResourceSelect();
    this.setupDateControls();
    this.setupEventListeners();
    this.renderScheduleGrid();
  },

  async reloadRecursos() {
    this.recursos = await SupabaseService.getRecursos();
    this.populateResourceSelect();
    this.renderScheduleGrid();
  },

  async reloadSalas() {
    this.salas = await SupabaseService.getSalas();
    this.populateTurmaSelect();
  },

  // PREENCHER DROPDOWN DE TURMAS (COM AS SALAS DO CARÔMETRO)
  populateTurmaSelect() {
    const turmaSelect = document.getElementById('scheduleTurma');
    if (!turmaSelect) return;

    const salasObj = (this.salas && this.salas.length > 0) ? this.salas : TODAS_AS_SALAS_OBJETOS;
    const salasEF = salasObj.filter(s => s.ciclo === 'EF').map(s => s.codigo);
    const salasEM = salasObj.filter(s => s.ciclo === 'EM').map(s => s.codigo);
    const outrasSalas = salasObj.filter(s => s.ciclo !== 'EF' && s.ciclo !== 'EM').map(s => s.codigo);

    let html = '<option value="" disabled selected>Selecione a turma...</option>';

    if (salasEF.length > 0) {
      html += '<optgroup label="Ensino Fundamental (6º ao 9º)">';
      salasEF.forEach(s => {
        html += `<option value="${s}">Turma ${s}</option>`;
      });
      html += '</optgroup>';
    }

    if (salasEM.length > 0) {
      html += '<optgroup label="Ensino Médio (1º ao 3º)">';
      salasEM.forEach(s => {
        html += `<option value="${s}">Turma ${s}</option>`;
      });
      html += '</optgroup>';
    }

    if (outrasSalas.length > 0) {
      html += '<optgroup label="Outras Turmas">';
      outrasSalas.forEach(s => {
        html += `<option value="${s}">Turma ${s}</option>`;
      });
      html += '</optgroup>';
    }

    turmaSelect.innerHTML = html;
  },

  populateResourceSelect() {
    const resourceSelect = document.getElementById('scheduleResource');
    if (!resourceSelect) return;

    const recursosList = (this.recursos && this.recursos.length > 0) ? this.recursos : RECURSOS_PLANILHA_INICIAIS;
    let html = '';
    recursosList.forEach(r => {
      html += `<option value="${r.nome}">${r.icon || '📦'} ${r.nome}</option>`;
    });
    resourceSelect.innerHTML = html;
  },

  // CONFIGURAR CONTROLE DE DATAS
  setupDateControls() {
    const dateInput = document.getElementById('scheduleDateInput');
    if (dateInput) {
      dateInput.value = this.currentDate;
    }
    this.updateDateDisplay();
  },

  updateDateDisplay() {
    const dateDisplay = document.getElementById('scheduleDayFormatted');
    const dateInput = document.getElementById('scheduleDateInput');

    if (dateInput) {
      dateInput.value = this.currentDate;
    }

    if (dateDisplay) {
      try {
        const [year, month, day] = this.currentDate.split('-').map(Number);
        const dateObj = new Date(year, month - 1, day);
        const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        const formatted = dateObj.toLocaleDateString('pt-BR', options);
        dateDisplay.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
      } catch (e) {
        dateDisplay.textContent = this.formatDateBR(this.currentDate);
      }
    }
  },

  setupEventListeners() {
    // Mudança direta no input de data
    const dateInput = document.getElementById('scheduleDateInput');
    if (dateInput) {
      dateInput.addEventListener('change', (e) => {
        if (e.target.value) {
          this.currentDate = e.target.value;
          this.updateDateDisplay();
          this.renderScheduleGrid();
        }
      });
    }

    // Botão Dia Anterior
    const btnPrev = document.getElementById('btnPrevDay');
    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        this.changeDay(-1);
      });
    }

    // Botão Próximo Dia
    const btnNext = document.getElementById('btnNextDay');
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        this.changeDay(1);
      });
    }

    // Botão Hoje
    const btnToday = document.getElementById('btnTodaySchedule');
    if (btnToday) {
      btnToday.addEventListener('click', () => {
        this.currentDate = getTodayIsoDate(0);
        this.updateDateDisplay();
        this.renderScheduleGrid();
      });
    }

    // Botão Novo Agendamento (Hero)
    const btnNew = document.getElementById('btnOpenNewScheduleModal');
    if (btnNew) {
      btnNew.addEventListener('click', () => {
        this.openScheduleModal(RECURSOS_PLANILHA[0].nome, AULAS_PLANILHA[0]);
      });
    }

    // Botão Imprimir Planilha
    const btnPrint = document.getElementById('btnPrintSchedule');
    if (btnPrint) {
      btnPrint.addEventListener('click', () => {
        window.print();
      });
    }

    // Submissão do Formulário de Agendamento da Planilha
    const scheduleForm = document.getElementById('scheduleForm');
    if (scheduleForm) {
      scheduleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSaveSchedule();
      });
    }

    // Botão Desmarcar / Cancelar Horário
    const btnCancelSlot = document.getElementById('btnCancelScheduleSlot');
    if (btnCancelSlot) {
      btnCancelSlot.addEventListener('click', () => {
        if (this.activeBookingId) {
          this.deleteBooking(this.activeBookingId);
          App.closeModal('scheduleModal');
        }
      });
    }
  },

  changeDay(offset) {
    const [year, month, day] = this.currentDate.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    dateObj.setDate(dateObj.getDate() + offset);

    const newYear = dateObj.getFullYear();
    const newMonth = String(dateObj.getMonth() + 1).padStart(2, '0');
    const newDay = String(dateObj.getDate()).padStart(2, '0');

    this.currentDate = `${newYear}-${newMonth}-${newDay}`;
    this.updateDateDisplay();
    this.renderScheduleGrid();
  },

  // ========================================================
  // RENDERIZAÇÃO DA PLANILHA (TABELA DE HORÁRIOS)
  // ========================================================
  renderScheduleGrid() {
    const tbody = document.getElementById('scheduleTableBody');
    const statsPill = document.getElementById('scheduleDayStats');
    if (!tbody) return;

    // Filtrar agendamentos para a data atual
    const agendamentosDoDia = this.agendamentos.filter(b => b.data === this.currentDate);

    const recursosList = (this.recursos && this.recursos.length > 0) ? this.recursos : RECURSOS_PLANILHA_INICIAIS;

    if (statsPill) {
      const totalSlots = recursosList.length * AULAS_PLANILHA.length;
      const ocupados = agendamentosDoDia.length;
      statsPill.textContent = `${ocupados} de ${totalSlots} aulas agendadas hoje`;
    }

    let html = '';

    // Linhas: Carrinho 1 a 4, Sala 1 e 4 e quaisquer recursos adicionados
    recursosList.forEach(recurso => {
      const tipoLabel = recurso.tipo === 'carrinho' ? 'Móvel' : 'Espaço';
      html += `
        <tr>
          <!-- Cabeçalho da Linha -->
          <th scope="row" class="resource-header-cell">
            <div class="resource-header-content">
              <span class="resource-icon-badge">${recurso.icon}</span>
              <div>
                <div>${recurso.nome}</div>
              </div>
              <span class="resource-badge-tag">${tipoLabel}</span>
            </div>
          </th>
      `;

      // Colunas: Aula 1, Aula 2, Aula 3, Aula 4, Aula 5, Aula 6
      AULAS_PLANILHA.forEach(aula => {
        const agendamento = agendamentosDoDia.find(b => b.recurso === recurso.nome && b.aula === aula);

        if (agendamento) {
          // CÉLULA OCUPADA - MOSTRANDO PROFESSOR, TURMA E OBSERVAÇÃO
          const obsAttr = agendamento.observacao ? `title="Obs: ${agendamento.observacao.replace(/"/g, '&quot;')}"` : '';
          const obsIcon = agendamento.observacao ? `
            <span class="cell-obs-indicator" title="${agendamento.observacao.replace(/"/g, '&quot;')}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="16" x2="12" y2="12"/>
                <line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            </span>
          ` : '';

          html += `
            <td class="schedule-cell cell-occupied" 
                onclick="AgendamentoModule.onCellClick('${recurso.nome}', '${aula}', '${agendamento.id}')"
                title="Agendado para ${agendamento.professor} (${agendamento.turma}) - Clique para editar ou desmarcar">
              <div class="cell-occupied-inner">
                <div class="cell-prof-row">
                  <span class="cell-prof-name">${agendamento.professor}</span>
                </div>
                <div class="cell-meta-row">
                  <span class="cell-turma-badge">Turma ${agendamento.turma}</span>
                  ${obsIcon}
                </div>
              </div>
            </td>
          `;
        } else {
          // CÉLULA LIVRE / DISPONÍVEL
          html += `
            <td class="schedule-cell cell-available" 
                onclick="AgendamentoModule.onCellClick('${recurso.nome}', '${aula}')"
                title="Horário livre - Clique para agendar ${recurso.nome} na ${aula}">
              <div class="cell-available-inner">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                <span>Livre</span>
              </div>
            </td>
          `;
        }
      });

      html += '</tr>';
    });

    tbody.innerHTML = html;
  },

  // ========================================================
  // INTERAÇÃO AO CLICAR NA CÉLULA
  // ========================================================
  onCellClick(recursoNome, aulaNome, bookingId = null) {
    this.openScheduleModal(recursoNome, aulaNome, bookingId);
  },

  openScheduleModal(recursoNome, aulaNome, bookingId = null) {
    const form = document.getElementById('scheduleForm');
    form.reset();
    this.clearErrors();

    const titleEl = document.getElementById('scheduleModalTitle');
    const idInput = document.getElementById('scheduleBookingId');
    const resourceSelect = document.getElementById('scheduleResource');
    const lessonSelect = document.getElementById('scheduleLesson');
    const dateInput = document.getElementById('scheduleDate');
    const teacherInput = document.getElementById('scheduleTeacher');
    const turmaSelect = document.getElementById('scheduleTurma');
    const obsInput = document.getElementById('scheduleObs');
    const btnCancel = document.getElementById('btnCancelScheduleSlot');

    // Preencher dados básicos
    resourceSelect.value = recursoNome;
    lessonSelect.value = aulaNome;
    dateInput.value = this.currentDate;

    if (bookingId) {
      // Modo Edição / Visualização de célula já agendada
      const agendamento = this.agendamentos.find(b => b.id === bookingId);
      if (!agendamento) return;

      this.activeBookingId = bookingId;
      idInput.value = agendamento.id;
      titleEl.textContent = `Editar Agendamento - ${recursoNome} (${aulaNome})`;
      resourceSelect.value = agendamento.recurso;
      lessonSelect.value = agendamento.aula;
      dateInput.value = agendamento.data;
      teacherInput.value = agendamento.professor;
      turmaSelect.value = agendamento.turma;
      obsInput.value = agendamento.observacao || '';

      if (btnCancel) btnCancel.style.display = 'inline-flex';
    } else {
      // Modo Novo Agendamento
      this.activeBookingId = null;
      idInput.value = '';
      titleEl.textContent = `Agendar ${recursoNome} - ${aulaNome}`;

      if (btnCancel) btnCancel.style.display = 'none';
    }

    App.openModal('scheduleModal');
  },

  clearErrors() {
    document.querySelectorAll('#scheduleModal .form-error').forEach(el => el.classList.remove('visible'));
    document.querySelectorAll('#scheduleModal .form-input, #scheduleModal .form-select').forEach(el => el.classList.remove('has-error'));
  },

  // ========================================================
  // SALVAR COM VALIDAÇÃO DE CONFLITO RIGOROSA
  // ========================================================
  async handleSaveSchedule() {
    this.clearErrors();

    const idInput = document.getElementById('scheduleBookingId');
    const resourceSelect = document.getElementById('scheduleResource');
    const lessonSelect = document.getElementById('scheduleLesson');
    const dateInput = document.getElementById('scheduleDate');
    const teacherInput = document.getElementById('scheduleTeacher');
    const turmaSelect = document.getElementById('scheduleTurma');
    const obsInput = document.getElementById('scheduleObs');

    const id = idInput.value;
    const recurso = resourceSelect.value;
    const aula = lessonSelect.value;
    const data = dateInput.value;
    const professor = teacherInput.value.trim();
    const turma = turmaSelect.value;
    const observacao = obsInput.value.trim();

    let isValid = true;

    if (!recurso) {
      document.getElementById('scheduleResourceError').classList.add('visible');
      resourceSelect.classList.add('has-error');
      isValid = false;
    }

    if (!aula) {
      document.getElementById('scheduleLessonError').classList.add('visible');
      lessonSelect.classList.add('has-error');
      isValid = false;
    }

    if (!data) {
      document.getElementById('scheduleDateError').classList.add('visible');
      dateInput.classList.add('has-error');
      isValid = false;
    }

    if (!turma) {
      document.getElementById('scheduleTurmaError').classList.add('visible');
      turmaSelect.classList.add('has-error');
      isValid = false;
    }

    if (!professor || professor.length < 2) {
      document.getElementById('scheduleTeacherError').classList.add('visible');
      teacherInput.classList.add('has-error');
      isValid = false;
    }

    if (!isValid) return;

    // ========================================================
    // REGRA FUNDAMENTAL: NÃO PERMITIR DOIS AGENDAMENTOS NO MESMO MATERIAL E AULA
    // ========================================================
    const conflito = this.agendamentos.find(b => 
      b.recurso === recurso && 
      b.aula === aula && 
      b.data === data && 
      b.id !== id
    );

    if (conflito) {
      const dataFormatada = this.formatDateBR(data);
      App.showToast(
        `Horário Ocupado: O "${recurso}" já está agendado na ${aula} em ${dataFormatada} para ${conflito.professor} (Turma ${conflito.turma})!`, 
        'danger',
        5000
      );
      document.getElementById('scheduleLessonError').textContent = `Conflito! Horário já ocupado por ${conflito.professor}.`;
      document.getElementById('scheduleLessonError').classList.add('visible');
      lessonSelect.classList.add('has-error');
      return;
    }

    if (id) {
      // Atualizar existente
      const agendamentoAtualizado = {
        id,
        recurso,
        aula,
        data,
        professor,
        turma,
        observacao
      };
      await SupabaseService.saveAgendamento(agendamentoAtualizado);
      App.showToast(`Agendamento de ${recurso} (${aula}) atualizado com sucesso!`, 'success');
    } else {
      // Criar novo
      const novoAgendamento = {
        id: 'ag-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        recurso,
        aula,
        data,
        professor,
        turma,
        observacao
      };
      await SupabaseService.saveAgendamento(novoAgendamento);
      App.showToast(`Agendamento salvo: ${recurso} para ${professor} (${turma}) na ${aula}!`, 'success');
    }

    this.agendamentos = await SupabaseService.getAgendamentos();
    App.closeModal('scheduleModal');

    // Se o agendamento foi salvo para outra data, ajusta a data ativa para exibi-lo imediatamente
    if (this.currentDate !== data) {
      this.currentDate = data;
      this.updateDateDisplay();
    }

    this.renderScheduleGrid();
  },

  async deleteBooking(id) {
    const b = this.agendamentos.find(item => item.id === id);
    const label = b ? `${b.recurso} (${b.aula})` : 'Horário';
    await SupabaseService.deleteAgendamento(id);
    this.agendamentos = await SupabaseService.getAgendamentos();
    App.showToast(`Horário de ${label} desmarcado.`, 'warning');
    this.renderScheduleGrid();
  },

  formatDateBR(isoDate) {
    if (!isoDate) return '';
    const [ano, mes, dia] = isoDate.split('-');
    return `${dia}/${mes}/${ano}`;
  }
};
