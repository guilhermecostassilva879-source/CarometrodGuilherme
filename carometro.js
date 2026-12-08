/**
 * SISTEMA ESCOLAR - MÓDULO CARÔMETRO
 * Gerenciamento visual de alunos organizado por sala
 * Salas: 6A-D, 7A-D, 8A-D, 9A-D, 1A-F, 2A-F, 3A-F
 */

const CarometroModule = {
  // Estado local do módulo
  salas: [],
  alunos: [],
  selectedAvatarColor: AVATAR_CORES[0],
  currentPhotoBase64: '',
  studentToDeleteId: null,

  async init() {
    this.salas = await SupabaseService.getSalas();
    this.alunos = await SupabaseService.getAlunos();
    this.populateRoomSelects();
    this.setupAvatarColors();
    this.setupEventListeners();
    this.renderCarometro();
  },

  async reloadSalas() {
    this.salas = await SupabaseService.getSalas();
    this.populateRoomSelects();
    this.renderCarometro();
  },

  // PREENCHER SELECTS DE SALAS (FILTRO E CADASTRO)
  populateRoomSelects() {
    const filterSalaSelect = document.getElementById('filterSala');
    const studentSalaSelect = document.getElementById('studentSala');

    const salasObj = (this.salas && this.salas.length > 0) ? this.salas : TODAS_AS_SALAS_OBJETOS;
    const salasEF = salasObj.filter(s => s.ciclo === 'EF').map(s => s.codigo);
    const salasEM = salasObj.filter(s => s.ciclo === 'EM').map(s => s.codigo);
    const outrasSalas = salasObj.filter(s => s.ciclo !== 'EF' && s.ciclo !== 'EM').map(s => s.codigo);

    // Helper para gerar HTML de optgroups
    const generateOptionsHtml = (includeAllOption = false) => {
      let html = '';
      if (includeAllOption) {
        html += `<option value="todas">Todas as Salas (${salasObj.length} salas)</option>`;
      }

      if (salasEF.length > 0) {
        html += '<optgroup label="Ensino Fundamental (6º ao 9º)">';
        salasEF.forEach(s => {
          html += `<option value="${s}">Sala ${s}</option>`;
        });
        html += '</optgroup>';
      }

      if (salasEM.length > 0) {
        html += '<optgroup label="Ensino Médio (1º ao 3º)">';
        salasEM.forEach(s => {
          html += `<option value="${s}">Sala ${s}</option>`;
        });
        html += '</optgroup>';
      }

      if (outrasSalas.length > 0) {
        html += '<optgroup label="Outras Turmas">';
        outrasSalas.forEach(s => {
          html += `<option value="${s}">Sala ${s}</option>`;
        });
        html += '</optgroup>';
      }

      return html;
    };

    if (filterSalaSelect) filterSalaSelect.innerHTML = generateOptionsHtml(true);
    if (studentSalaSelect) studentSalaSelect.innerHTML = '<option value="" disabled selected>Selecione a sala...</option>' + generateOptionsHtml(false);
  },

  // CONFIGURAR PALETA DE CORES PARA AVATARES
  setupAvatarColors() {
    const container = document.getElementById('presetColorsContainer');
    if (!container) return;

    container.innerHTML = '';
    AVATAR_CORES.forEach((cor, index) => {
      const dot = document.createElement('div');
      dot.className = `preset-color-dot ${index === 0 ? 'active' : ''}`;
      dot.style.backgroundColor = cor;
      dot.title = `Cor do avatar: ${cor}`;
      dot.addEventListener('click', () => {
        document.querySelectorAll('.preset-color-dot').forEach(d => d.classList.remove('active'));
        dot.classList.add('active');
        this.selectedAvatarColor = cor;
        if (!this.currentPhotoBase64) {
          this.updateAvatarPreview();
        }
      });
      container.appendChild(dot);
    });
  },

  // ATUALIZAR PREVIEW DO AVATAR NO FORMULÁRIO
  updateAvatarPreview() {
    const previewImg = document.getElementById('photoPreviewImg');
    const placeholder = document.getElementById('photoPlaceholder');
    const removeBtn = document.getElementById('btnRemovePhoto');
    const nameInput = document.getElementById('studentName');

    if (this.currentPhotoBase64) {
      previewImg.src = this.currentPhotoBase64;
      previewImg.style.display = 'block';
      placeholder.style.display = 'none';
      removeBtn.style.display = 'inline-block';
    } else {
      previewImg.style.display = 'none';
      placeholder.style.display = 'flex';
      removeBtn.style.display = 'none';

      const nome = nameInput.value.trim();
      const initials = this.getInitials(nome || '?');
      placeholder.innerHTML = `<span style="font-size:1.8rem;font-weight:800;color:#fff;">${initials}</span>`;
      placeholder.style.backgroundColor = this.selectedAvatarColor;
    }
  },

  getInitials(name) {
    if (!name || name === '?') return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },

  // REDIMENSIONAR E COMPRIMIR IMAGEM (CANVAS)
  compressImage(file, maxWidth = 260, maxHeight = 260, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Manter proporção quadrada cortando no centro
        const size = Math.min(width, height);
        const startX = (width - size) / 2;
        const startY = (height - size) / 2;

        canvas.width = maxWidth;
        canvas.height = maxHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, startX, startY, size, size, 0, 0, maxWidth, maxHeight);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
        callback(compressedDataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  },

  // CONFIGURAR EVENT LISTENERS DO CARÔMETRO
  setupEventListeners() {
    // Busca em tempo real
    const searchInput = document.getElementById('carometroSearchInput');
    const searchClear = document.getElementById('carometroSearchClear');

    searchInput.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      searchClear.style.display = val.length > 0 ? 'block' : 'none';
      this.renderCarometro();
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchClear.style.display = 'none';
      searchInput.focus();
      this.renderCarometro();
    });

    // Filtros por Segmento e por Sala
    const filterSegmento = document.getElementById('filterSegmento');
    const filterSala = document.getElementById('filterSala');
    const sortOrder = document.getElementById('sortOrder');

    filterSegmento.addEventListener('change', (e) => {
      const seg = e.target.value;
      // Atualizar as opções do select de sala correspondente
      this.updateSalaFilterOptions(seg);
      this.renderCarometro();
    });

    filterSala.addEventListener('change', () => {
      this.renderCarometro();
    });

    sortOrder.addEventListener('change', () => {
      this.renderCarometro();
    });

    // Botão de Cadastrar Aluno
    document.getElementById('btnOpenNewStudentModal').addEventListener('click', () => {
      this.openStudentModal();
    });

    // Botão de Imprimir
    document.getElementById('btnPrintCarometro').addEventListener('click', () => {
      window.print();
    });

    // Input de Foto (Upload do PC)
    const photoInput = document.getElementById('studentPhotoInput');
    photoInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        if (!file.type.startsWith('image/')) {
          App.showToast('Por favor, selecione um arquivo de imagem válido.', 'warning');
          return;
        }
        this.compressImage(file, 260, 260, (base64) => {
          this.currentPhotoBase64 = base64;
          this.updateAvatarPreview();
        });
      }
    });

    // Remover Foto
    document.getElementById('btnRemovePhoto').addEventListener('click', () => {
      this.currentPhotoBase64 = '';
      photoInput.value = '';
      this.updateAvatarPreview();
    });

    // Atualização em tempo real das iniciais no formulário
    document.getElementById('studentName').addEventListener('input', () => {
      if (!this.currentPhotoBase64) {
        this.updateAvatarPreview();
      }
    });

    // Submissão do Formulário de Aluno
    document.getElementById('studentForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSaveStudent();
    });

    // Confirmação de Exclusão
    document.getElementById('btnConfirmDeleteAction').addEventListener('click', () => {
      if (this.studentToDeleteId) {
        this.deleteStudent(this.studentToDeleteId);
        this.studentToDeleteId = null;
        App.closeModal('confirmDeleteModal');
      }
    });

    // Botão de Editar a partir da ficha do aluno
    document.getElementById('btnEditFromDetail').addEventListener('click', () => {
      const studentId = document.getElementById('btnEditFromDetail').dataset.studentId;
      if (studentId) {
        App.closeModal('viewStudentModal');
        this.openStudentModal(studentId);
      }
    });
  },

  updateSalaFilterOptions(segmento) {
    const filterSala = document.getElementById('filterSala');
    const salasObj = (this.salas && this.salas.length > 0) ? this.salas : TODAS_AS_SALAS_OBJETOS;
    let salasDisponiveis = salasObj;

    if (segmento === 'EF') salasDisponiveis = salasObj.filter(s => s.ciclo === 'EF');
    if (segmento === 'EM') salasDisponiveis = salasObj.filter(s => s.ciclo === 'EM');

    let html = `<option value="todas">Todas as Salas (${salasDisponiveis.length} salas)</option>`;
    salasDisponiveis.forEach(s => {
      html += `<option value="${s.codigo}">Sala ${s.codigo}</option>`;
    });
    filterSala.innerHTML = html;
  },

  // ABRIR MODAL DE ALUNO (NOVO OU EDIÇÃO)
  openStudentModal(studentId = null, preSelectedSala = null) {
    const form = document.getElementById('studentForm');
    form.reset();
    this.clearErrors();

    const titleEl = document.getElementById('studentModalTitle');
    const idInput = document.getElementById('studentId');
    const photoInput = document.getElementById('studentPhotoInput');
    photoInput.value = '';

    if (studentId) {
      // Modo Edição
      const aluno = this.alunos.find(a => a.id === studentId);
      if (!aluno) return;

      titleEl.textContent = `Editar Aluno - ${aluno.nome}`;
      idInput.value = aluno.id;
      document.getElementById('studentName').value = aluno.nome;
      document.getElementById('studentSala').value = aluno.sala;
      document.getElementById('studentNumero').value = aluno.numero;
      document.getElementById('studentObs').value = aluno.obs || '';

      this.currentPhotoBase64 = aluno.foto || '';
      this.selectedAvatarColor = aluno.avatarCor || AVATAR_CORES[0];
    } else {
      // Modo Novo Cadastro
      titleEl.textContent = 'Cadastrar Novo Aluno';
      idInput.value = '';
      this.currentPhotoBase64 = '';
      this.selectedAvatarColor = AVATAR_CORES[Math.floor(Math.random() * AVATAR_CORES.length)];

      if (preSelectedSala) {
        document.getElementById('studentSala').value = preSelectedSala;
        // Sugerir próximo número de chamada
        const proximoNum = this.getNextCallNumber(preSelectedSala);
        document.getElementById('studentNumero').value = proximoNum;
      }
    }

    // Atualizar seletor de cor ativo
    document.querySelectorAll('.preset-color-dot').forEach(dot => {
      dot.classList.toggle('active', dot.style.backgroundColor === this.selectedAvatarColor);
    });

    this.updateAvatarPreview();
    App.openModal('studentModal');
  },

  getNextCallNumber(sala) {
    const alunosDaSala = this.alunos.filter(a => a.sala === sala);
    if (alunosDaSala.length === 0) return 1;
    const max = Math.max(...alunosDaSala.map(a => a.numero));
    return max + 1;
  },

  clearErrors() {
    document.querySelectorAll('.form-error').forEach(el => el.classList.remove('visible'));
    document.querySelectorAll('.form-input, .form-select').forEach(el => el.classList.remove('has-error'));
  },

  // SALVAR OU ATUALIZAR ALUNO
  async handleSaveStudent() {
    this.clearErrors();

    const nameInput = document.getElementById('studentName');
    const salaSelect = document.getElementById('studentSala');
    const numeroInput = document.getElementById('studentNumero');
    const obsInput = document.getElementById('studentObs');
    const idInput = document.getElementById('studentId');

    const nome = nameInput.value.trim();
    const sala = salaSelect.value;
    const numero = parseInt(numeroInput.value, 10);
    const obs = obsInput.value.trim();
    const id = idInput.value;

    let isValid = true;

    if (!nome || nome.length < 2) {
      document.getElementById('studentNameError').classList.add('visible');
      nameInput.classList.add('has-error');
      isValid = false;
    }

    if (!sala) {
      document.getElementById('studentSalaError').classList.add('visible');
      salaSelect.classList.add('has-error');
      isValid = false;
    }

    if (isNaN(numero) || numero < 1 || numero > 99) {
      document.getElementById('studentNumeroError').classList.add('visible');
      numeroInput.classList.add('has-error');
      isValid = false;
    }

    // Verificar se já existe aluno com esse número de chamada na mesma sala
    const conflitoNumero = this.alunos.find(a => a.sala === sala && a.numero === numero && a.id !== id);
    if (conflitoNumero) {
      document.getElementById('studentNumeroError').textContent = `O número ${numero} já pertence a "${conflitoNumero.nome}" nesta sala.`;
      document.getElementById('studentNumeroError').classList.add('visible');
      numeroInput.classList.add('has-error');
      isValid = false;
    }

    if (!isValid) return;

    if (id) {
      // Atualizar existente
      const alunoAtualizado = {
        id,
        nome,
        sala,
        numero,
        obs,
        foto: this.currentPhotoBase64,
        avatarCor: this.selectedAvatarColor
      };
      await SupabaseService.saveAluno(alunoAtualizado);
      App.showToast(`Aluno "${nome}" atualizado com sucesso!`, 'success');
    } else {
      // Criar novo
      const newStudent = {
        id: 'alu-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        nome,
        sala,
        numero,
        obs,
        foto: this.currentPhotoBase64,
        avatarCor: this.selectedAvatarColor
      };
      await SupabaseService.saveAluno(newStudent);
      App.showToast(`Aluno "${nome}" cadastrado na Sala ${sala}!`, 'success');
    }

    this.alunos = await SupabaseService.getAlunos();
    App.closeModal('studentModal');
    this.renderCarometro();
  },

  // CONFIRMAÇÃO E EXCLUSÃO DE ALUNO
  promptDeleteStudent(id) {
    const aluno = this.alunos.find(a => a.id === id);
    if (!aluno) return;

    this.studentToDeleteId = id;
    document.getElementById('confirmDeleteMessage').innerHTML = `
      Tem certeza que deseja excluir o aluno <strong>${aluno.nome}</strong> (Nº ${aluno.numero} - Sala ${aluno.sala})?
    `;
    App.openModal('confirmDeleteModal');
  },

  async deleteStudent(id) {
    const aluno = this.alunos.find(a => a.id === id);
    const nome = aluno ? aluno.nome : 'Aluno';
    await SupabaseService.deleteAluno(id);
    this.alunos = await SupabaseService.getAlunos();
    App.showToast(`Aluno "${nome}" removido do sistema.`, 'danger');
    this.renderCarometro();
  },

  // VER FICHA / DETALHES DO ALUNO
  viewStudentProfile(id) {
    const aluno = this.alunos.find(a => a.id === id);
    if (!aluno) return;

    const content = document.getElementById('studentDetailContent');
    const salasObj = (this.salas && this.salas.length > 0) ? this.salas : TODAS_AS_SALAS_OBJETOS;
    const salaInfo = salasObj.find(s => s.codigo === aluno.sala);
    const isEM = salaInfo ? salaInfo.ciclo === 'EM' : SEGMENTOS.EM.includes(aluno.sala);
    const cicloNome = isEM ? 'Ensino Médio' : 'Ensino Fundamental';

    let avatarHtml = '';
    if (aluno.foto) {
      avatarHtml = `<img src="${aluno.foto}" alt="${aluno.nome}" class="student-detail-avatar">`;
    } else {
      const initials = this.getInitials(aluno.nome);
      avatarHtml = `
        <div class="student-detail-avatar" style="background-color: ${aluno.avatarCor || '#2563eb'}; display:flex; align-items:center; justify-content:center; color:#fff; font-size:2.5rem; font-weight:800;">
          ${initials}
        </div>
      `;
    }

    content.innerHTML = `
      ${avatarHtml}
      <h4 class="student-detail-name">${aluno.nome}</h4>
      <div class="student-detail-badges">
        <span class="room-badge ${isEM ? 'em-badge' : ''}">Sala ${aluno.sala}</span>
        <span class="badge badge-info">Chamada: Nº ${aluno.numero}</span>
      </div>
      <div class="student-detail-meta">
        <div><strong>Nome Completo:</strong> ${aluno.nome}</div>
        <div><strong>Número da Chamada:</strong> Nº ${aluno.numero}</div>
        <div><strong>Turma / Sala:</strong> Sala ${aluno.sala}</div>
        <div><strong>Ciclo Escolar:</strong> ${cicloNome}</div>
        <div><strong>Situação:</strong> <span style="color:var(--success); font-weight:700;">● Matriculado / Frequente</span></div>
        ${aluno.obs ? `<div><strong>Observações:</strong> ${aluno.obs}</div>` : '<div><strong>Observações:</strong> Nenhuma observação registrada.</div>'}
      </div>
    `;

    document.getElementById('btnEditFromDetail').dataset.studentId = aluno.id;
    App.openModal('viewStudentModal');
  },

  // ========================================================
  // RENDERIZAÇÃO PRINCIPAL DO CARÔMETRO
  // ========================================================
  renderCarometro() {
    const container = document.getElementById('carometroContainer');
    const statsText = document.getElementById('carometroStatsText');
    const chipsContainer = document.getElementById('quickRoomChips');

    const termoBusca = (document.getElementById('carometroSearchInput').value || '').trim().toLowerCase();
    const filtroSegmento = document.getElementById('filterSegmento').value;
    const filtroSala = document.getElementById('filterSala').value;
    const ordenacao = document.getElementById('sortOrder').value;

    // Filtrar Salas a exibir
    const salasObj = (this.salas && this.salas.length > 0) ? this.salas : TODAS_AS_SALAS_OBJETOS;
    let salasParaExibir = salasObj.map(s => s.codigo);

    const salasEF = salasObj.filter(s => s.ciclo === 'EF').map(s => s.codigo);
    const salasEM = salasObj.filter(s => s.ciclo === 'EM').map(s => s.codigo);

    if (filtroSegmento === 'EF') {
      salasParaExibir = salasParaExibir.filter(s => salasEF.includes(s));
    } else if (filtroSegmento === 'EM') {
      salasParaExibir = salasParaExibir.filter(s => salasEM.includes(s));
    }

    if (filtroSala !== 'todas') {
      salasParaExibir = salasParaExibir.filter(s => s === filtroSala);
    }

    // Filtrar Alunos por texto de busca
    let alunosFiltrados = this.alunos.filter(aluno => {
      if (!salasParaExibir.includes(aluno.sala)) return false;

      if (!termoBusca) return true;

      const nomeMatch = aluno.nome.toLowerCase().includes(termoBusca);
      const numeroMatch = aluno.numero.toString() === termoBusca;
      const salaMatch = aluno.sala.toLowerCase() === termoBusca;

      return nomeMatch || numeroMatch || salaMatch;
    });

    // Ordenação dos alunos
    alunosFiltrados.sort((a, b) => {
      if (ordenacao === 'numero-asc') return a.numero - b.numero;
      if (ordenacao === 'numero-desc') return b.numero - a.numero;
      if (ordenacao === 'nome-asc') return a.nome.localeCompare(b.nome);
      return 0;
    });

    // Atualizar Contadores
    const totalAlunos = this.alunos.length;
    const totalExibidos = alunosFiltrados.length;
    statsText.innerHTML = `Exibindo <strong>${totalExibidos}</strong> de <strong>${totalAlunos}</strong> alunos cadastrados (${salasParaExibir.length} salas ativas)`;

    // Renderizar Chips rápidos de salas com alunos
    chipsContainer.innerHTML = '';
    const salasComAlunos = [...new Set(this.alunos.map(a => a.sala))].sort();
    salasComAlunos.forEach(sala => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `room-chip ${filtroSala === sala ? 'active' : ''}`;
      chip.textContent = `${sala}`;
      chip.title = `Filtrar apenas Sala ${sala}`;
      chip.addEventListener('click', () => {
        document.getElementById('filterSala').value = sala;
        this.renderCarometro();
      });
      chipsContainer.appendChild(chip);
    });

    // Se estiver filtrando e não houver alunos
    if (salasParaExibir.length === 0) {
      container.innerHTML = `
        <div class="empty-room-state">
          <p>Nenhuma sala encontrada para os filtros selecionados.</p>
        </div>
      `;
      return;
    }

    // Montar Seções Separadas por Sala
    let html = '';

    salasParaExibir.forEach(sala => {
      const alunosDaSala = alunosFiltrados.filter(a => a.sala === sala);
      const salaInfo = salasObj.find(s => s.codigo === sala);
      const isEM = salaInfo ? salaInfo.ciclo === 'EM' : salasEM.includes(sala);
      const cicloTitulo = isEM ? 'Ensino Médio' : 'Ensino Fundamental';

      // Se há um termo de busca e essa sala não tem correspondências, podemos omitir para limpar o visual
      if (termoBusca && alunosDaSala.length === 0) {
        return;
      }

      html += `
        <section class="room-section" id="room-${sala}">
          <div class="room-header">
            <div class="room-title-group">
              <span class="room-badge ${isEM ? 'em-badge' : ''}">${sala}</span>
              <div class="room-info">
                <h3>Sala ${sala}</h3>
                <span>${cicloTitulo}</span>
              </div>
            </div>
            <div class="hero-actions">
              <span class="room-count-pill">${alunosDaSala.length} aluno(s)</span>
              <button type="button" class="btn btn-outline btn-sm" onclick="CarometroModule.openStudentModal(null, '${sala}')" title="Cadastrar aluno diretamente nesta sala">
                <span>➕ Aluno</span>
              </button>
            </div>
          </div>

          <div class="students-grid">
      `;

      if (alunosDaSala.length === 0) {
        html += `
          <div class="empty-room-state">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <p>Nenhum aluno cadastrado na Sala <strong>${sala}</strong> ainda.</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="CarometroModule.openStudentModal(null, '${sala}')">
              Cadastrar 1º Aluno da Sala ${sala}
            </button>
          </div>
        `;
      } else {
        alunosDaSala.forEach(aluno => {
          let avatarMarkup = '';
          if (aluno.foto) {
            avatarMarkup = `<img src="${aluno.foto}" alt="${aluno.nome}" class="student-avatar-img" loading="lazy">`;
          } else {
            const initials = this.getInitials(aluno.nome);
            avatarMarkup = `
              <div class="student-avatar-fallback" style="background-color: ${aluno.avatarCor || '#2563eb'};">
                ${initials}
              </div>
            `;
          }

          html += `
            <div class="student-card" data-student-id="${aluno.id}">
              <span class="student-call-number" title="Número da chamada">Nº ${aluno.numero}</span>
              
              <div class="student-card-actions">
                <button type="button" class="btn-icon-only" title="Editar aluno" onclick="CarometroModule.openStudentModal('${aluno.id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
                <button type="button" class="btn-icon-only btn-delete" title="Excluir aluno" onclick="CarometroModule.promptDeleteStudent('${aluno.id}')">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                </button>
              </div>

              <div class="student-avatar-wrapper" onclick="CarometroModule.viewStudentProfile('${aluno.id}')" title="Ver ficha de ${aluno.nome}">
                ${avatarMarkup}
              </div>

              <h4 class="student-name" onclick="CarometroModule.viewStudentProfile('${aluno.id}')" title="${aluno.nome}">${aluno.nome}</h4>
              <span class="student-room-tag">Sala ${aluno.sala}</span>

              <button type="button" class="btn-view-profile" onclick="CarometroModule.viewStudentProfile('${aluno.id}')">
                Ver Ficha
              </button>
            </div>
          `;
        });
      }

      html += `
          </div>
        </section>
      `;
    });

    if (termoBusca && html.trim() === '') {
      html = `
        <div class="empty-room-state" style="background:#fff; padding:3rem 1rem;">
          <p>Nenhum aluno encontrado para o termo "<strong>${termoBusca}</strong>".</p>
          <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('carometroSearchClear').click()">
            Limpar Busca
          </button>
        </div>
      `;
    }

    container.innerHTML = html;
  }
};
