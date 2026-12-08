-- ==========================================================================
-- SISTEMA ESCOLAR - SCHEMA SUPABASE (POSTGRESQL)
-- Execute este script no SQL Editor do seu projeto Supabase
-- ==========================================================================

-- 1. TABELA DE SALAS / TURMAS
CREATE TABLE IF NOT EXISTS public.salas (
    id TEXT PRIMARY KEY,
    codigo TEXT UNIQUE NOT NULL,
    ciclo TEXT NOT NULL DEFAULT 'EF', -- 'EF' (Ensino Fundamental) ou 'EM' (Ensino Médio)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. TABELA DE MATERIAIS E RECURSOS ESCOLARES
CREATE TABLE IF NOT EXISTS public.recursos (
    id TEXT PRIMARY KEY,
    nome TEXT UNIQUE NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'carrinho', -- 'carrinho' ou 'sala'
    icon TEXT NOT NULL DEFAULT '📦',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. TABELA DE ALUNOS (CARÔMETRO)
CREATE TABLE IF NOT EXISTS public.alunos (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    numero INTEGER NOT NULL,
    sala TEXT NOT NULL REFERENCES public.salas(codigo) ON UPDATE CASCADE ON DELETE RESTRICT,
    foto TEXT DEFAULT '',
    avatar_cor TEXT DEFAULT '#2563eb',
    obs TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT aluno_numero_sala_unique UNIQUE (numero, sala)
);

-- 4. TABELA DE AGENDAMENTOS (PLANILHA DE HORÁRIOS)
CREATE TABLE IF NOT EXISTS public.agendamentos (
    id TEXT PRIMARY KEY,
    recurso TEXT NOT NULL REFERENCES public.recursos(nome) ON UPDATE CASCADE ON DELETE RESTRICT,
    aula TEXT NOT NULL,
    data DATE NOT NULL,
    professor TEXT NOT NULL,
    turma TEXT NOT NULL,
    observacao TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    -- Regra fundamental: Não permitir dois agendamentos no mesmo material, aula e data
    CONSTRAINT agendamento_recurso_aula_data_unique UNIQUE (recurso, aula, data)
);

-- ==========================================================================
-- HABILITAR ROW LEVEL SECURITY (RLS) E LIBERAR ACESSO ANÔNIMO PARA DEMO
-- ==========================================================================
ALTER TABLE public.salas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Acesso total publico para salas" ON public.salas
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Acesso total publico para recursos" ON public.recursos
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Acesso total publico para alunos" ON public.alunos
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Acesso total publico para agendamentos" ON public.agendamentos
    FOR ALL USING (true) WITH CHECK (true);

-- ==========================================================================
-- CARGA INICIAL (SEED) DAS 34 SALAS SOLICITADAS
-- 6A-D, 7A-D, 8A-D, 9A-D, 1A-F, 2A-F e 3A-F
-- ==========================================================================
INSERT INTO public.salas (id, codigo, ciclo) VALUES
    ('sala-6a', '6A', 'EF'), ('sala-6b', '6B', 'EF'), ('sala-6c', '6C', 'EF'), ('sala-6d', '6D', 'EF'),
    ('sala-7a', '7A', 'EF'), ('sala-7b', '7B', 'EF'), ('sala-7c', '7C', 'EF'), ('sala-7d', '7D', 'EF'),
    ('sala-8a', '8A', 'EF'), ('sala-8b', '8B', 'EF'), ('sala-8c', '8C', 'EF'), ('sala-8d', '8D', 'EF'),
    ('sala-9a', '9A', 'EF'), ('sala-9b', '9B', 'EF'), ('sala-9c', '9C', 'EF'), ('sala-9d', '9D', 'EF'),
    ('sala-1a', '1A', 'EM'), ('sala-1b', '1B', 'EM'), ('sala-1c', '1C', 'EM'), ('sala-1d', '1D', 'EM'), ('sala-1e', '1E', 'EM'), ('sala-1f', '1F', 'EM'),
    ('sala-2a', '2A', 'EM'), ('sala-2b', '2B', 'EM'), ('sala-2c', '2C', 'EM'), ('sala-2d', '2D', 'EM'), ('sala-2e', '2E', 'EM'), ('sala-2f', '2F', 'EM'),
    ('sala-3a', '3A', 'EM'), ('sala-3b', '3B', 'EM'), ('sala-3c', '3C', 'EM'), ('sala-3d', '3D', 'EM'), ('sala-3e', '3E', 'EM'), ('sala-3f', '3F', 'EM')
ON CONFLICT (codigo) DO NOTHING;

-- ==========================================================================
-- CARGA INICIAL DOS MATERIAIS E SALAS DA PLANILHA
-- ==========================================================================
INSERT INTO public.recursos (id, nome, tipo, icon) VALUES
    ('rec-carrinho-1', 'Carrinho 1', 'carrinho', '🛒'),
    ('rec-carrinho-2', 'Carrinho 2', 'carrinho', '🛒'),
    ('rec-carrinho-3', 'Carrinho 3', 'carrinho', '🛒'),
    ('rec-carrinho-4', 'Carrinho 4', 'carrinho', '🛒'),
    ('rec-sala-1', 'Sala 1', 'sala', '🚪'),
    ('rec-sala-4', 'Sala 4', 'sala', '🚪')
ON CONFLICT (nome) DO NOTHING;
