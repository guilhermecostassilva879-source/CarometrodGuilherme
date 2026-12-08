/**
 * SISTEMA ESCOLAR - DEFINIÇÕES DE DADOS E PERSISTÊNCIA (localStorage)
 * - Carômetro: 34 salas (6A-D, 7A-D, 8A-D, 9A-D, 1A-F, 2A-F, 3A-F)
 * - Agendamento em Planilha:
 *     Colunas: Aula 1, Aula 2, Aula 3, Aula 4, Aula 5, Aula 6
 *     Linhas: Carrinho 1, Carrinho 2, Carrinho 3, Carrinho 4, Sala 1, Sala 4
 */

// DEFINIÇÃO DAS 34 SALAS DO CARÔMETRO
const TODAS_AS_SALAS = [
  // Ensino Fundamental (6º ao 9º)
  '6A', '6B', '6C', '6D',
  '7A', '7B', '7C', '7D',
  '8A', '8B', '8C', '8D',
  '9A', '9B', '9C', '9D',
  // Ensino Médio (1º ao 3º)
  '1A', '1B', '1C', '1D', '1E', '1F',
  '2A', '2B', '2C', '2D', '2E', '2F',
  '3A', '3B', '3C', '3D', '3E', '3F'
];

// OBJETOS DAS 34 SALAS INICIAIS PARA CARGA NO SUPABASE E GESTÃO DINÂMICA
const TODAS_AS_SALAS_OBJETOS = [
  // EF
  { id: 'sala-6a', codigo: '6A', ciclo: 'EF' },
  { id: 'sala-6b', codigo: '6B', ciclo: 'EF' },
  { id: 'sala-6c', codigo: '6C', ciclo: 'EF' },
  { id: 'sala-6d', codigo: '6D', ciclo: 'EF' },
  { id: 'sala-7a', codigo: '7A', ciclo: 'EF' },
  { id: 'sala-7b', codigo: '7B', ciclo: 'EF' },
  { id: 'sala-7c', codigo: '7C', ciclo: 'EF' },
  { id: 'sala-7d', codigo: '7D', ciclo: 'EF' },
  { id: 'sala-8a', codigo: '8A', ciclo: 'EF' },
  { id: 'sala-8b', codigo: '8B', ciclo: 'EF' },
  { id: 'sala-8c', codigo: '8C', ciclo: 'EF' },
  { id: 'sala-8d', codigo: '8D', ciclo: 'EF' },
  { id: 'sala-9a', codigo: '9A', ciclo: 'EF' },
  { id: 'sala-9b', codigo: '9B', ciclo: 'EF' },
  { id: 'sala-9c', codigo: '9C', ciclo: 'EF' },
  { id: 'sala-9d', codigo: '9D', ciclo: 'EF' },
  // EM
  { id: 'sala-1a', codigo: '1A', ciclo: 'EM' },
  { id: 'sala-1b', codigo: '1B', ciclo: 'EM' },
  { id: 'sala-1c', codigo: '1C', ciclo: 'EM' },
  { id: 'sala-1d', codigo: '1D', ciclo: 'EM' },
  { id: 'sala-1e', codigo: '1E', ciclo: 'EM' },
  { id: 'sala-1f', codigo: '1F', ciclo: 'EM' },
  { id: 'sala-2a', codigo: '2A', ciclo: 'EM' },
  { id: 'sala-2b', codigo: '2B', ciclo: 'EM' },
  { id: 'sala-2c', codigo: '2C', ciclo: 'EM' },
  { id: 'sala-2d', codigo: '2D', ciclo: 'EM' },
  { id: 'sala-2e', codigo: '2E', ciclo: 'EM' },
  { id: 'sala-2f', codigo: '2F', ciclo: 'EM' },
  { id: 'sala-3a', codigo: '3A', ciclo: 'EM' },
  { id: 'sala-3b', codigo: '3B', ciclo: 'EM' },
  { id: 'sala-3c', codigo: '3C', ciclo: 'EM' },
  { id: 'sala-3d', codigo: '3D', ciclo: 'EM' },
  { id: 'sala-3e', codigo: '3E', ciclo: 'EM' },
  { id: 'sala-3f', codigo: '3F', ciclo: 'EM' }
];

// SEGMENTOS PARA FILTROS
const SEGMENTOS = {
  EF: ['6A', '6B', '6C', '6D', '7A', '7B', '7C', '7D', '8A', '8B', '8C', '8D', '9A', '9B', '9C', '9D'],
  EM: ['1A', '1B', '1C', '1D', '1E', '1F', '2A', '2B', '2C', '2D', '2E', '2F', '3A', '3B', '3C', '3D', '3E', '3F']
};

// ========================================================
// ESTRUTURA DA PLANILHA DE AGENDAMENTO
// ========================================================
// MATERIAIS E SALAS INICIAIS DA PLANILHA
const RECURSOS_PLANILHA_INICIAIS = [
  { id: 'rec-carrinho-1', nome: 'Carrinho 1', tipo: 'carrinho', icon: '🛒' },
  { id: 'rec-carrinho-2', nome: 'Carrinho 2', tipo: 'carrinho', icon: '🛒' },
  { id: 'rec-carrinho-3', nome: 'Carrinho 3', tipo: 'carrinho', icon: '🛒' },
  { id: 'rec-carrinho-4', nome: 'Carrinho 4', tipo: 'carrinho', icon: '🛒' },
  { id: 'rec-sala-1', nome: 'Sala 1', tipo: 'sala', icon: '🚪' },
  { id: 'rec-sala-4', nome: 'Sala 4', tipo: 'sala', icon: '🚪' }
];

let RECURSOS_PLANILHA = [...RECURSOS_PLANILHA_INICIAIS];

// COLUNAS (Aulas)
const AULAS_PLANILHA = [
  'Aula 1',
  'Aula 2',
  'Aula 3',
  'Aula 4',
  'Aula 5',
  'Aula 6'
];

// CORES DE AVATAR PARA QUANDO O ALUNO NÃO TIVER FOTO
const AVATAR_CORES = [
  '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#0891b2', '#4f46e5', '#d97706'
];

// DADOS INICIAIS EXEMPLO DE ESTUDANTES
const ALUNOS_INICIAIS = [
  // 6A
  {
    id: 'alu-6a-01',
    nome: 'Ana Beatriz Souza',
    numero: 1,
    sala: '6A',
    foto: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#db2777',
    obs: 'Representante de turma'
  },
  {
    id: 'alu-6a-02',
    nome: 'Bernardo Lima Alves',
    numero: 2,
    sala: '6A',
    foto: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#2563eb',
    obs: ''
  },
  {
    id: 'alu-6a-03',
    nome: 'Camila Fernandes Ribeiro',
    numero: 3,
    sala: '6A',
    foto: '',
    avatarCor: '#059669',
    obs: 'Transporte escolar linha 04'
  },
  {
    id: 'alu-6a-04',
    nome: 'Davi Lucca Barbosa',
    numero: 4,
    sala: '6A',
    foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#ea580c',
    obs: ''
  },

  // 7B
  {
    id: 'alu-7b-01',
    nome: 'Eduardo Moreira Santos',
    numero: 1,
    sala: '7B',
    foto: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#7c3aed',
    obs: 'Atleta do time de vôlei'
  },
  {
    id: 'alu-7b-02',
    nome: 'Fernanda Caroline Dias',
    numero: 2,
    sala: '7B',
    foto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#0891b2',
    obs: 'Vice-representante'
  },

  // 8C
  {
    id: 'alu-8c-01',
    nome: 'Gabriel Pires Rezende',
    numero: 5,
    sala: '8C',
    foto: '',
    avatarCor: '#4f46e5',
    obs: 'Monitor de Matemática'
  },
  {
    id: 'alu-8c-02',
    nome: 'Helena Vasconcelos',
    numero: 12,
    sala: '8C',
    foto: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#db2777',
    obs: ''
  },

  // 9D
  {
    id: 'alu-9d-01',
    nome: 'Igor Matheus Carvalho',
    numero: 7,
    sala: '9D',
    foto: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#d97706',
    obs: 'Grêmio Estudantil'
  },
  {
    id: 'alu-9d-02',
    nome: 'Julia Martins Costa',
    numero: 14,
    sala: '9D',
    foto: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#059669',
    obs: ''
  },

  // 1A
  {
    id: 'alu-1a-01',
    nome: 'Kauã Rodrigues Prado',
    numero: 1,
    sala: '1A',
    foto: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#2563eb',
    obs: 'Clube de Robótica'
  },
  {
    id: 'alu-1a-02',
    nome: 'Larissa Manoela Siqueira',
    numero: 2,
    sala: '1A',
    foto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#7c3aed',
    obs: ''
  },
  {
    id: 'alu-1a-03',
    nome: 'Matheus Henrique Neves',
    numero: 3,
    sala: '1A',
    foto: '',
    avatarCor: '#0891b2',
    obs: ''
  },

  // 2C
  {
    id: 'alu-2c-01',
    nome: 'Natália Cristina Faria',
    numero: 8,
    sala: '2C',
    foto: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#db2777',
    obs: 'Olimpíada de Física'
  },
  {
    id: 'alu-2c-02',
    nome: 'Otávio Augusto Teles',
    numero: 15,
    sala: '2C',
    foto: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#ea580c',
    obs: ''
  },

  // 3F
  {
    id: 'alu-3f-01',
    nome: 'Pedro Henrique Nogueira',
    numero: 10,
    sala: '3F',
    foto: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#4f46e5',
    obs: 'Comissão de Formatura'
  },
  {
    id: 'alu-3f-02',
    nome: 'Rafaela Cristina Pires',
    numero: 18,
    sala: '3F',
    foto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=faces',
    avatarCor: '#059669',
    obs: 'Pré-vestibular'
  }
];

// HELPER PARA FORMATAR DATA ISO (YYYY-MM-DD)
function getTodayIsoDate(daysOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// DADOS INICIAIS DA PLANILHA DE AGENDAMENTO
const AGENDAMENTOS_PLANILHA_INICIAIS = [
  {
    id: 'ag-01',
    recurso: 'Carrinho 1',
    aula: 'Aula 2',
    data: getTodayIsoDate(0),
    professor: 'Prof. Carlos Eduardo',
    turma: '9D',
    observacao: 'Pesquisa e apresentação em grupo'
  },
  {
    id: 'ag-02',
    recurso: 'Carrinho 2',
    aula: 'Aula 4',
    data: getTodayIsoDate(0),
    professor: 'Profa. Mariana Bastos',
    turma: '1A',
    observacao: 'Atividade no Google Sala de Aula'
  },
  {
    id: 'ag-03',
    recurso: 'Sala 1',
    aula: 'Aula 1',
    data: getTodayIsoDate(0),
    professor: 'Profa. Patrícia Silveira',
    turma: '6A',
    observacao: 'Exibição de vídeo pedagógico'
  },
  {
    id: 'ag-04',
    recurso: 'Sala 4',
    aula: 'Aula 5',
    data: getTodayIsoDate(0),
    professor: 'Prof. Roberto Mendes',
    turma: '3F',
    observacao: 'Simulado preparatório'
  },
  {
    id: 'ag-05',
    recurso: 'Carrinho 3',
    aula: 'Aula 3',
    data: getTodayIsoDate(1),
    professor: 'Profa. Fernanda Lima',
    turma: '7B',
    observacao: 'Aula de Língua Inglesa'
  }
];

// GERENCIADOR DE ARMAZENAMENTO (LOCALSTORAGE)
const STORAGE_KEYS = {
  ALUNOS: 'sistema_escolar_alunos_v2',
  AGENDAMENTOS_PLANILHA: 'sistema_escolar_agendamentos_planilha_v1'
};

const StorageService = {
  getAlunos() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ALUNOS);
      if (!data) {
        this.saveAlunos(ALUNOS_INICIAIS);
        return ALUNOS_INICIAIS;
      }
      return JSON.parse(data);
    } catch (e) {
      console.error('Erro ao ler alunos do localStorage:', e);
      return ALUNOS_INICIAIS;
    }
  },

  saveAlunos(alunos) {
    try {
      localStorage.setItem(STORAGE_KEYS.ALUNOS, JSON.stringify(alunos));
    } catch (e) {
      console.error('Erro ao salvar alunos:', e);
    }
  },

  getAgendamentos() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.AGENDAMENTOS_PLANILHA);
      if (!data) {
        this.saveAgendamentos(AGENDAMENTOS_PLANILHA_INICIAIS);
        return AGENDAMENTOS_PLANILHA_INICIAIS;
      }
      return JSON.parse(data);
    } catch (e) {
      console.error('Erro ao ler agendamentos da planilha:', e);
      return AGENDAMENTOS_PLANILHA_INICIAIS;
    }
  },

  saveAgendamentos(agendamentos) {
    try {
      localStorage.setItem(STORAGE_KEYS.AGENDAMENTOS_PLANILHA, JSON.stringify(agendamentos));
    } catch (e) {
      console.error('Erro ao salvar agendamentos da planilha:', e);
    }
  }
};
