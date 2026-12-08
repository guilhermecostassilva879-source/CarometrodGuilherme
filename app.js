/**
 * SISTEMA ESCOLAR - APLICAÇÃO PRINCIPAL (APP)
 * Inicialização geral, roteamento entre abas, gerenciamento de modais e notificações
 */

const App = {
  activeModal: null,

  async init() {
    this.setupTheme();
    this.setupMobileMenu();
    this.setupDateDisplay();
    this.setupNavigation();
    this.setupModalDismissers();

    if (typeof SupabaseService !== 'undefined') {
      SupabaseService.init();
    }

    this.setupManagerModal();

    // Inicializar submódulos
    if (typeof CarometroModule !== 'undefined') {
      await CarometroModule.init();
    }

    if (typeof AgendamentoModule !== 'undefined') {
      await AgendamentoModule.init();
    }
  },

  // GERENCIAMENTO DE MODO ESCURO (DARK MODE)
  setupTheme() {
    const btn = document.getElementById('btnThemeToggle');

    // Recuperar tema salvo ou preferência do sistema
    const savedTheme = localStorage.getItem('sistema_escolar_theme');
    const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme ? savedTheme : (systemPrefersDark ? 'dark' : 'light');

    this.applyTheme(initialTheme);

    if (btn) {
      btn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.applyTheme(newTheme);
        localStorage.setItem('sistema_escolar_theme', newTheme);
        this.showToast(newTheme === 'dark' ? 'Modo Escuro ativado.' : 'Modo Claro ativado.', 'info', 2200);
      });
    }
  },

  applyTheme(theme) {
    const label = document.getElementById('themeLabelText');
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (label) label.textContent = 'Escuro';
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (label) label.textContent = 'Claro';
    }
  },

  // MENU MOBILE HAMBÚRGUER
  setupMobileMenu() {
    const toggleBtn = document.getElementById('btnMenuToggle');
    const nav = document.getElementById('mainNav');
    if (!toggleBtn || !nav) return;

    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = nav.classList.contains('menu-open');
      if (isOpen) {
        this.closeMobileMenu();
      } else {
        this.openMobileMenu();
      }
    });

    // Fechar ao clicar fora
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('menu-open') && !nav.contains(e.target) && !toggleBtn.contains(e.target)) {
        this.closeMobileMenu();
      }
    });
  },

  openMobileMenu() {
    const toggleBtn = document.getElementById('btnMenuToggle');
    const nav = document.getElementById('mainNav');
    if (!nav || !toggleBtn) return;

    nav.classList.add('menu-open');
    toggleBtn.setAttribute('aria-expanded', 'true');
    const openIcon = toggleBtn.querySelector('.menu-open-icon');
    const closeIcon = toggleBtn.querySelector('.menu-close-icon');
    if (openIcon) openIcon.style.display = 'none';
    if (closeIcon) closeIcon.style.display = 'block';
  },

  closeMobileMenu() {
    const toggleBtn = document.getElementById('btnMenuToggle');
    const nav = document.getElementById('mainNav');
    if (!nav || !toggleBtn) return;

    nav.classList.remove('menu-open');
    toggleBtn.setAttribute('aria-expanded', 'false');
    const openIcon = toggleBtn.querySelector('.menu-open-icon');
    const closeIcon = toggleBtn.querySelector('.menu-close-icon');
    if (openIcon) openIcon.style.display = 'block';
    if (closeIcon) closeIcon.style.display = 'none';
  },

  // DATA ATUAL FORMATADA EM PORTUGUÊS
  setupDateDisplay() {
    const el = document.getElementById('currentDateText');
    if (!el) return;

    try {
      const now = new Date();
      const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
      const formatted = now.toLocaleDateString('pt-BR', options);
      // Capitalizar primeira letra
      el.textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    } catch (e) {
      el.textContent = 'Ano Letivo 2026';
    }
  },

  // CONTROLE DE NAVEGAÇÃO ENTRE AS ABAS
  setupNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const sections = document.querySelectorAll('.app-section');

    navButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');

        // Atualizar estado visual dos botões
        navButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Fechar menu mobile se estiver aberto
        this.closeMobileMenu();

        // Exibir seção correta
        sections.forEach(sec => {
          if (sec.id === targetId) {
            sec.classList.add('active');
          } else {
            sec.classList.remove('active');
          }
        });

        // Se trocou para Agendamento, renderiza a planilha atualizada
        if (targetId === 'section-agendamento' && typeof AgendamentoModule !== 'undefined') {
          AgendamentoModule.renderScheduleGrid();
        }

        // Se trocou para Carômetro, garante render atualizado
        if (targetId === 'section-carometro' && typeof CarometroModule !== 'undefined') {
          CarometroModule.renderCarometro();
        }
      });
    });
  },

  // GERENCIAMENTO GLOBAL DE MODAIS (TECLADO ESC, BOTÃO FECHAR E CLIQUE FORA)
  setupModalDismissers() {
    // Botões que fecham modais
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        const modalId = btn.getAttribute('data-close-modal');
        this.closeModal(modalId);
      });
    });

    // Fechar ao clicar no backdrop (fora do modal)
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal(modal.id);
        }
      });
    });

    // Fechar com a tecla ESC
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal) {
        this.closeModal(this.activeModal);
      }
    });
  },

  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    this.activeModal = modalId;
    document.body.style.overflow = 'hidden'; // Evita scroll do fundo
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    this.activeModal = null;
    document.body.style.overflow = '';
  },

  // NOTIFICAÇÕES TOAST
  showToast(message, type = 'info', duration = 3800) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let iconSvg = '';
    if (type === 'success') {
      iconSvg = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
      `;
    } else if (type === 'danger') {
      iconSvg = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="15" y1="9" x2="9" y2="15"/>
          <line x1="9" y1="9" x2="15" y2="15"/>
        </svg>
      `;
    } else if (type === 'warning') {
      iconSvg = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2.5">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      `;
    } else {
      iconSvg = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
      `;
    }

    toast.innerHTML = `
      ${iconSvg}
      <div style="flex:1;">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, duration);
  },

  // GERENCIAMENTO DO MODAL DE SALAS, RECURSOS E SUPABASE
  setupManagerModal() {
    const btnOpen = document.getElementById('btnOpenManagerModal');
    if (btnOpen) {
      btnOpen.addEventListener('click', async () => {
        await this.loadManagerData();
        this.openModal('managerModal');
      });
    }

    // Abas do gerenciador
    const tabButtons = document.querySelectorAll('.manager-tab-btn');
    const tabPanels = document.querySelectorAll('.manager-tab-panel');

    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTabId = btn.getAttribute('data-manager-tab');

        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        tabPanels.forEach(p => {
          if (p.id === targetTabId) {
            p.classList.add('active');
          } else {
            p.classList.remove('active');
          }
        });
      });
    });

    // Form Adicionar Sala
    const formAddSala = document.getElementById('formAddSala');
    if (formAddSala) {
      formAddSala.addEventListener('submit', async (e) => {
        e.preventDefault();
        const codigoInput = document.getElementById('newSalaCodigo');
        const cicloSelect = document.getElementById('newSalaCiclo');
        const codigo = (codigoInput.value || '').trim().toUpperCase();
        const ciclo = cicloSelect.value || 'EF';

        if (!codigo) return;

        try {
          await SupabaseService.addSala(codigo, ciclo);
          codigoInput.value = '';
          this.showToast(`Sala ${codigo} (${ciclo}) cadastrada com sucesso!`, 'success');
          await this.renderManagerSalasList();
          if (typeof CarometroModule !== 'undefined') await CarometroModule.reloadSalas();
          if (typeof AgendamentoModule !== 'undefined') await AgendamentoModule.reloadSalas();
        } catch (err) {
          this.showToast(err.message || 'Erro ao cadastrar sala.', 'danger');
        }
      });
    }

    // Form Adicionar Recurso / Material
    const formAddRecurso = document.getElementById('formAddRecurso');
    if (formAddRecurso) {
      formAddRecurso.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nomeInput = document.getElementById('newRecursoNome');
        const iconSelect = document.getElementById('newRecursoIcon');
        const nome = (nomeInput.value || '').trim();
        const [icon, tipo] = (iconSelect.value || '📦|carrinho').split('|');

        if (!nome) return;

        try {
          await SupabaseService.addRecurso(nome, tipo, icon);
          nomeInput.value = '';
          this.showToast(`Recurso "${nome}" adicionado à planilha!`, 'success');
          await this.renderManagerRecursosList();
          if (typeof AgendamentoModule !== 'undefined') await AgendamentoModule.reloadRecursos();
        } catch (err) {
          this.showToast(err.message || 'Erro ao adicionar recurso.', 'danger');
        }
      });
    }

    // Form Supabase Config
    const formSupabase = document.getElementById('supabaseConfigForm');
    const urlInput = document.getElementById('supabaseUrlInput');
    const keyInput = document.getElementById('supabaseKeyInput');
    const btnSync = document.getElementById('btnSyncNow');

    if (formSupabase) {
      if (urlInput && SupabaseService.config.url) urlInput.value = SupabaseService.config.url;
      if (keyInput && SupabaseService.config.anonKey) keyInput.value = SupabaseService.config.anonKey;

      formSupabase.addEventListener('submit', async (e) => {
        e.preventDefault();
        const url = (urlInput.value || '').trim();
        const key = (keyInput.value || '').trim();

        SupabaseService.saveConfig(url, key);
        const ok = await SupabaseService.checkConnection();

        if (ok) {
          this.showToast('Conectado ao Supabase com sucesso! Nuvem ativa.', 'success');
        } else if (url && key) {
          this.showToast('Configuração salva. Verifique se o banco e tabelas foram criados no Supabase.', 'warning', 6000);
        } else {
          this.showToast('Configuração salva no modo local.', 'info');
        }
      });
    }

    if (btnSync) {
      btnSync.addEventListener('click', async () => {
        btnSync.disabled = true;
        const originalText = btnSync.innerHTML;
        btnSync.innerHTML = '<span>⏳ Sincronizando...</span>';

        const res = await SupabaseService.syncAll();
        if (res.success) {
          this.showToast(res.message, 'success');
          await this.loadManagerData();
          if (typeof CarometroModule !== 'undefined') await CarometroModule.init();
          if (typeof AgendamentoModule !== 'undefined') await AgendamentoModule.init();
        } else {
          this.showToast(res.message, 'warning');
        }

        btnSync.disabled = false;
        btnSync.innerHTML = originalText;
      });
    }
  },

  async loadManagerData() {
    await this.renderManagerSalasList();
    await this.renderManagerRecursosList();
    const urlInput = document.getElementById('supabaseUrlInput');
    const keyInput = document.getElementById('supabaseKeyInput');
    if (urlInput && SupabaseService.config.url) urlInput.value = SupabaseService.config.url;
    if (keyInput && SupabaseService.config.anonKey) keyInput.value = SupabaseService.config.anonKey;
  },

  async renderManagerSalasList() {
    const listContainer = document.getElementById('salasManagerList');
    const badge = document.getElementById('totalSalasCountBadge');
    if (!listContainer) return;

    const salas = await SupabaseService.getSalas();
    if (badge) badge.textContent = `${salas.length} salas`;

    let html = '';
    salas.forEach(s => {
      const isEM = s.ciclo === 'EM';
      html += `
        <div class="manager-item-card">
          <div class="manager-item-name">
            <span class="room-badge ${isEM ? 'em-badge' : ''}" style="font-size:0.68rem; padding:0.1rem 0.35rem;">${s.ciclo}</span>
            <span>Sala ${s.codigo}</span>
          </div>
          <button type="button" class="btn-delete-manager-item" title="Excluir Sala ${s.codigo}" onclick="App.handleDeleteSala('${s.codigo}')">
            &times;
          </button>
        </div>
      `;
    });
    listContainer.innerHTML = html;
  },

  async handleDeleteSala(codigo) {
    const alunos = await SupabaseService.getAlunos();
    const alunosNaSala = alunos.filter(a => a.sala === codigo);
    if (alunosNaSala.length > 0) {
      this.showToast(`Não é possível excluir a Sala ${codigo}, pois existem ${alunosNaSala.length} aluno(s) nela. Remova os alunos primeiro.`, 'warning', 5000);
      return;
    }

    if (confirm(`Confirma a exclusão da Sala ${codigo}?`)) {
      await SupabaseService.deleteSala(codigo);
      this.showToast(`Sala ${codigo} removida.`, 'info');
      await this.renderManagerSalasList();
      if (typeof CarometroModule !== 'undefined') await CarometroModule.reloadSalas();
      if (typeof AgendamentoModule !== 'undefined') await AgendamentoModule.reloadSalas();
    }
  },

  async renderManagerRecursosList() {
    const listContainer = document.getElementById('recursosManagerList');
    const badge = document.getElementById('totalRecursosCountBadge');
    if (!listContainer) return;

    const recursos = await SupabaseService.getRecursos();
    if (badge) badge.textContent = `${recursos.length} recursos`;

    let html = '';
    recursos.forEach(r => {
      html += `
        <div class="manager-item-card">
          <div class="manager-item-name">
            <span>${r.icon || '📦'}</span>
            <span>${r.nome}</span>
          </div>
          <button type="button" class="btn-delete-manager-item" title="Excluir ${r.nome}" onclick="App.handleDeleteRecurso('${r.id}', '${r.nome}')">
            &times;
          </button>
        </div>
      `;
    });
    listContainer.innerHTML = html;
  },

  async handleDeleteRecurso(id, nome) {
    const agendamentos = await SupabaseService.getAgendamentos();
    const agNaRecurso = agendamentos.filter(b => b.recurso === nome);
    if (agNaRecurso.length > 0) {
      this.showToast(`Não é possível excluir "${nome}" pois existem ${agNaRecurso.length} agendamento(s) para este recurso.`, 'warning', 5000);
      return;
    }

    if (confirm(`Confirma a exclusão do material/espaço "${nome}"?`)) {
      await SupabaseService.deleteRecurso(id);
      this.showToast(`"${nome}" removido da planilha.`, 'info');
      await this.renderManagerRecursosList();
      if (typeof AgendamentoModule !== 'undefined') await AgendamentoModule.reloadRecursos();
    }
  }
};

// Iniciar a aplicação após o carregamento do DOM
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
