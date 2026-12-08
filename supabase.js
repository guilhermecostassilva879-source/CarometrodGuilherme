/**
 * SISTEMA ESCOLAR - INTEGRAÇÃO SUPABASE & CAMADA DE DADOS HÍBRIDA
 * - Persistência no Supabase (Nuvem) com sincronização em localStorage.
 * - Os dados NUNCA desaparecem ao recarregar a página, mesmo sem internet ou antes de configurar as chaves.
 * - Preparado para inclusão futura de novas salas, novos alunos e novos materiais/recursos.
 */

const SupabaseService = {
  client: null,
  isConnected: false,
  config: {
    url: '',
    anonKey: ''
  },

  // CHAVES DE ARMAZENAMENTO LOCAL
  STORAGE_KEYS: {
    CONFIG: 'sistema_escolar_supabase_config_v1',
    SALAS: 'sistema_escolar_salas_v2',
    RECURSOS: 'sistema_escolar_recursos_v2',
    ALUNOS: 'sistema_escolar_alunos_v2',
    AGENDAMENTOS: 'sistema_escolar_agendamentos_planilha_v1'
  },

  init() {
    this.loadConfig();
    this.initClient();
  },

  loadConfig() {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEYS.CONFIG);
      if (saved) {
        this.config = JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Erro ao carregar configurações do Supabase:', e);
    }
  },

  saveConfig(url, anonKey) {
    this.config = { url: url.trim(), anonKey: anonKey.trim() };
    localStorage.setItem(this.STORAGE_KEYS.CONFIG, JSON.stringify(this.config));
    return this.initClient();
  },

  initClient() {
    if (window.supabase && this.config.url && this.config.anonKey) {
      try {
        this.client = window.supabase.createClient(this.config.url, this.config.anonKey);
        this.checkConnection();
        return true;
      } catch (e) {
        console.error('Falha ao inicializar cliente Supabase:', e);
        this.client = null;
        this.isConnected = false;
        this.updateStatusBadge();
        return false;
      }
    } else {
      this.client = null;
      this.isConnected = false;
      this.updateStatusBadge();
      return false;
    }
  },

  async checkConnection() {
    if (!this.client) {
      this.isConnected = false;
      this.updateStatusBadge();
      return false;
    }

    try {
      const { data, error } = await this.client.from('salas').select('id').limit(1);
      if (error) throw error;
      this.isConnected = true;
      this.updateStatusBadge();
      return true;
    } catch (e) {
      console.warn('Supabase não conectado (usando armazenamento seguro local):', e.message || e);
      this.isConnected = false;
      this.updateStatusBadge();
      return false;
    }
  },

  updateStatusBadge() {
    const badge = document.getElementById('supabaseStatusBadge');
    if (!badge) return;

    if (this.isConnected) {
      badge.className = 'status-indicator connected';
      badge.title = 'Supabase Conectado (Sincronização em Nuvem ativa)';
      badge.innerHTML = '<span class="status-dot"></span><span>Supabase Online</span>';
    } else if (this.config.url) {
      badge.className = 'status-indicator warning';
      badge.title = 'Tentando conectar ao Supabase ou verificar permissões RLS';
      badge.innerHTML = '<span class="status-dot"></span><span>Verificar Conexão</span>';
    } else {
      badge.className = 'status-indicator local';
      badge.title = 'Modo Local Ativo (Dados salvos com segurança no navegador)';
      badge.innerHTML = '<span class="status-dot"></span><span>Modo Local / Configurar</span>';
    }
  },

  // ========================================================
  // GESTÃO DINÂMICA DE SALAS / TURMAS
  // ========================================================
  async getSalas() {
    // 1. Tentar ler do Supabase se conectado
    if (this.client && this.isConnected) {
      try {
        const { data, error } = await this.client
          .from('salas')
          .select('*')
          .order('codigo', { ascending: true });

        if (!error && data && data.length > 0) {
          // Atualizar cache local
          const salasMapeadas = data.map(s => ({
            id: s.id,
            codigo: s.codigo,
            ciclo: s.ciclo
          }));
          localStorage.setItem(this.STORAGE_KEYS.SALAS, JSON.stringify(salasMapeadas));
          return salasMapeadas;
        }
      } catch (e) {
        console.warn('Erro ao consultar salas no Supabase, usando cache local:', e);
      }
    }

    // 2. Fallback Seguro: LocalStorage
    try {
      const cached = localStorage.getItem(this.STORAGE_KEYS.SALAS);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {}

    // 3. Semente Inicial padrão das 34 salas
    const defaultSalas = TODAS_AS_SALAS_OBJETOS;
    localStorage.setItem(this.STORAGE_KEYS.SALAS, JSON.stringify(defaultSalas));
    return defaultSalas;
  },

  async addSala(codigo, ciclo = 'EF') {
    codigo = codigo.trim().toUpperCase();
    const id = 'sala-' + codigo.toLowerCase().replace(/[^a-z0-9]/g, '');

    const novaSala = { id, codigo, ciclo };

    // Salvar localmente primeiro
    const salas = await this.getSalas();
    if (salas.some(s => s.codigo === codigo)) {
      throw new Error(`A sala ${codigo} já existe!`);
    }

    salas.push(novaSala);
    // Ordenar salas
    salas.sort((a, b) => a.codigo.localeCompare(b.codigo));
    localStorage.setItem(this.STORAGE_KEYS.SALAS, JSON.stringify(salas));

    // Salvar no Supabase se disponível
    if (this.client && this.isConnected) {
      try {
        const { error } = await this.client.from('salas').insert([{ id, codigo, ciclo }]);
        if (error) console.error('Erro ao inserir sala no Supabase:', error);
      } catch (e) {
        console.warn('Erro ao sincronizar nova sala com Supabase:', e);
      }
    }

    return novaSala;
  },

  async deleteSala(codigo) {
    let salas = await this.getSalas();
    salas = salas.filter(s => s.codigo !== codigo);
    localStorage.setItem(this.STORAGE_KEYS.SALAS, JSON.stringify(salas));

    if (this.client && this.isConnected) {
      try {
        await this.client.from('salas').delete().eq('codigo', codigo);
      } catch (e) {
        console.warn('Erro ao excluir sala no Supabase:', e);
      }
    }
  },

  // ========================================================
  // GESTÃO DINÂMICA DE MATERIAIS / RECURSOS DA PLANILHA
  // ========================================================
  async getRecursos() {
    if (this.client && this.isConnected) {
      try {
        const { data, error } = await this.client
          .from('recursos')
          .select('*')
          .order('nome', { ascending: true });

        if (!error && data && data.length > 0) {
          localStorage.setItem(this.STORAGE_KEYS.RECURSOS, JSON.stringify(data));
          return data;
        }
      } catch (e) {
        console.warn('Erro ao consultar recursos no Supabase:', e);
      }
    }

    try {
      const cached = localStorage.getItem(this.STORAGE_KEYS.RECURSOS);
      if (cached) return JSON.parse(cached);
    } catch (e) {}

    const defaultRecursos = RECURSOS_PLANILHA_INICIAIS;
    localStorage.setItem(this.STORAGE_KEYS.RECURSOS, JSON.stringify(defaultRecursos));
    return defaultRecursos;
  },

  async addRecurso(nome, tipo = 'carrinho', icon = '📦') {
    nome = nome.trim();
    const id = 'rec-' + Date.now().toString(36);
    const novo = { id, nome, tipo, icon };

    const recursos = await this.getRecursos();
    if (recursos.some(r => r.nome.toLowerCase() === nome.toLowerCase())) {
      throw new Error(`O recurso "${nome}" já existe!`);
    }

    recursos.push(novo);
    localStorage.setItem(this.STORAGE_KEYS.RECURSOS, JSON.stringify(recursos));

    if (this.client && this.isConnected) {
      try {
        await this.client.from('recursos').insert([novo]);
      } catch (e) {
        console.warn('Erro ao inserir recurso no Supabase:', e);
      }
    }

    return novo;
  },

  async deleteRecurso(id) {
    let recursos = await this.getRecursos();
    recursos = recursos.filter(r => r.id !== id);
    localStorage.setItem(this.STORAGE_KEYS.RECURSOS, JSON.stringify(recursos));

    if (this.client && this.isConnected) {
      try {
        await this.client.from('recursos').delete().eq('id', id);
      } catch (e) {
        console.warn('Erro ao excluir recurso no Supabase:', e);
      }
    }
  },

  // ========================================================
  // GESTÃO DE ALUNOS (CARÔMETRO)
  // ========================================================
  async getAlunos() {
    if (this.client && this.isConnected) {
      try {
        const { data, error } = await this.client
          .from('alunos')
          .select('*')
          .order('numero', { ascending: true });

        if (!error && data) {
          const mapeados = data.map(a => ({
            id: a.id,
            nome: a.nome,
            numero: a.numero,
            sala: a.sala,
            foto: a.foto || '',
            avatarCor: a.avatar_cor || '#2563eb',
            obs: a.obs || ''
          }));
          localStorage.setItem(this.STORAGE_KEYS.ALUNOS, JSON.stringify(mapeados));
          return mapeados;
        }
      } catch (e) {
        console.warn('Erro ao buscar alunos no Supabase:', e);
      }
    }

    try {
      const cached = localStorage.getItem(this.STORAGE_KEYS.ALUNOS);
      if (cached) return JSON.parse(cached);
    } catch (e) {}

    const defaultAlunos = ALUNOS_INICIAIS;
    localStorage.setItem(this.STORAGE_KEYS.ALUNOS, JSON.stringify(defaultAlunos));
    return defaultAlunos;
  },

  async saveAluno(aluno) {
    let alunos = await this.getAlunos();
    const index = alunos.findIndex(a => a.id === aluno.id);

    if (index !== -1) {
      alunos[index] = { ...alunos[index], ...aluno };
    } else {
      alunos.push(aluno);
    }

    // Salvar localmente imediatamente para nunca perder
    localStorage.setItem(this.STORAGE_KEYS.ALUNOS, JSON.stringify(alunos));

    // Salvar no Supabase
    if (this.client && this.isConnected) {
      try {
        const payload = {
          id: aluno.id,
          nome: aluno.nome,
          numero: aluno.numero,
          sala: aluno.sala,
          foto: aluno.foto || '',
          avatar_cor: aluno.avatarCor || '#2563eb',
          obs: aluno.obs || ''
        };
        const { error } = await this.client.from('alunos').upsert(payload);
        if (error) console.error('Erro no upsert de aluno no Supabase:', error);
      } catch (e) {
        console.warn('Falha na sincronização do aluno com o Supabase:', e);
      }
    }
  },

  async deleteAluno(id) {
    let alunos = await this.getAlunos();
    alunos = alunos.filter(a => a.id !== id);
    localStorage.setItem(this.STORAGE_KEYS.ALUNOS, JSON.stringify(alunos));

    if (this.client && this.isConnected) {
      try {
        await this.client.from('alunos').delete().eq('id', id);
      } catch (e) {
        console.warn('Erro ao excluir aluno no Supabase:', e);
      }
    }
  },

  // ========================================================
  // GESTÃO DE AGENDAMENTOS (PLANILHA)
  // ========================================================
  async getAgendamentos() {
    if (this.client && this.isConnected) {
      try {
        const { data, error } = await this.client
          .from('agendamentos')
          .select('*')
          .order('data', { ascending: true });

        if (!error && data) {
          const mapeados = data.map(b => ({
            id: b.id,
            recurso: b.recurso,
            aula: b.aula,
            data: b.data,
            professor: b.professor,
            turma: b.turma,
            observacao: b.observacao || ''
          }));
          localStorage.setItem(this.STORAGE_KEYS.AGENDAMENTOS, JSON.stringify(mapeados));
          return mapeados;
        }
      } catch (e) {
        console.warn('Erro ao buscar agendamentos no Supabase:', e);
      }
    }

    try {
      const cached = localStorage.getItem(this.STORAGE_KEYS.AGENDAMENTOS);
      if (cached) return JSON.parse(cached);
    } catch (e) {}

    const defaultBookings = AGENDAMENTOS_PLANILHA_INICIAIS;
    localStorage.setItem(this.STORAGE_KEYS.AGENDAMENTOS, JSON.stringify(defaultBookings));
    return defaultBookings;
  },

  async saveAgendamento(agendamento) {
    let bookings = await this.getAgendamentos();
    const index = bookings.findIndex(b => b.id === agendamento.id);

    if (index !== -1) {
      bookings[index] = { ...bookings[index], ...agendamento };
    } else {
      bookings.push(agendamento);
    }

    localStorage.setItem(this.STORAGE_KEYS.AGENDAMENTOS, JSON.stringify(bookings));

    if (this.client && this.isConnected) {
      try {
        const payload = {
          id: agendamento.id,
          recurso: agendamento.recurso,
          aula: agendamento.aula,
          data: agendamento.data,
          professor: agendamento.professor,
          turma: agendamento.turma,
          observacao: agendamento.observacao || ''
        };
        const { error } = await this.client.from('agendamentos').upsert(payload);
        if (error) console.error('Erro ao salvar agendamento no Supabase:', error);
      } catch (e) {
        console.warn('Falha na sincronização do agendamento com o Supabase:', e);
      }
    }
  },

  async deleteAgendamento(id) {
    let bookings = await this.getAgendamentos();
    bookings = bookings.filter(b => b.id !== id);
    localStorage.setItem(this.STORAGE_KEYS.AGENDAMENTOS, JSON.stringify(bookings));

    if (this.client && this.isConnected) {
      try {
        await this.client.from('agendamentos').delete().eq('id', id);
      } catch (e) {
        console.warn('Erro ao excluir agendamento no Supabase:', e);
      }
    }
  },

  // SINCRONIZAR TUDO (PULL DO SUPABASE)
  async syncAll() {
    if (!this.client || !this.isConnected) {
      return { success: false, message: 'Supabase não conectado.' };
    }

    try {
      await this.getSalas();
      await this.getRecursos();
      await this.getAlunos();
      await this.getAgendamentos();
      return { success: true, message: 'Dados sincronizados com o Supabase com sucesso!' };
    } catch (e) {
      return { success: false, message: 'Erro na sincronização: ' + (e.message || e) };
    }
  }
};
