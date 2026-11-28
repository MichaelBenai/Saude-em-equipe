-- ============================================================================
-- Seed 001 (Piloto MVP): Dados 100% Fictícios para Desenvolvimento e Testes
-- Conformidade: docs/ARQUITETURA_LGPD.md e GEMINI.md
-- Conteúdo: 1 UBS, 2 Equipes, 5 Profissionais (1 de cada cargo), 20 Pacientes,
--           6 Demandas logísticas e registros iniciais em logs_auditoria.
-- ATENÇÃO: Usar APENAS em ambiente piloto/testes. Nunca usar dados reais aqui.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. UNIDADE (1 UBS Fictícia)
-- ----------------------------------------------------------------------------
INSERT INTO unidades (id, nome, cnes, ativo)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  'UBS Boa Esperança (Piloto Fictício)',
  '0001234',
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. EQUIPES (2 Equipes para validar isolamento entre equipes da mesma UBS)
-- ----------------------------------------------------------------------------
INSERT INTO equipes (id, unidade_id, nome, ativo)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    'ESF 01 - Setor Norte',
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111101',
    'ESF 02 - Setor Sul',
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. PROFISSIONAIS (5 Profissionais — 1 de cada cargo RBAC)
-- Senha padrão de teste local (armazenada APENAS como hash bcrypt): Piloto@2026
-- Obs.: A Técnica de Enfermagem inicia com aceitou_termo_em = NULL para testar
--       a trava de primeiro acesso da Etapa 2.
-- ----------------------------------------------------------------------------
INSERT INTO profissionais (
  id, unidade_id, equipe_id, nome, cpf_ou_matricula, senha_hash,
  cargo, horarios, ativo, data_desligamento, aceitou_termo_em
)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111101',
    NULL,
    'Roberto Almeida (Fictício)',
    'MAT-GEST-001',
    crypt('Piloto@2026', gen_salt('bf', 10)),
    'Gestor',
    '{"seg_sex": "08:00-17:00"}'::jsonb,
    TRUE,
    NULL,
    NOW()
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    'Dr. Marcelo Ribeiro (Fictício)',
    'MAT-MED-002',
    crypt('Piloto@2026', gen_salt('bf', 10)),
    'Medico',
    '{"seg_sex": "08:00-16:00"}'::jsonb,
    TRUE,
    NULL,
    NOW()
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'Enf. Camila Nogueira (Fictício)',
    'MAT-ENF-003',
    crypt('Piloto@2026', gen_salt('bf', 10)),
    'Enfermeiro',
    '{"seg_sex": "07:30-16:30"}'::jsonb,
    TRUE,
    NULL,
    NOW()
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    'Beatriz Santana (Fictício)',
    'MAT-TEC-004',
    crypt('Piloto@2026', gen_salt('bf', 10)),
    'Tecnico',
    '{"seg_sex": "07:00-15:00"}'::jsonb,
    TRUE,
    NULL,
    NULL -- Pendente de aceite do Termo de Confidencialidade (teste de trava)
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    'Carla Mendes (Fictício)',
    'MAT-ACS-005',
    crypt('Piloto@2026', gen_salt('bf', 10)),
    'ACS',
    '{"seg_sex": "08:00-17:00", "microarea": "Microárea 02"}'::jsonb,
    TRUE,
    NULL,
    NOW()
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. PACIENTES (20 Pacientes Fictícios — 10 na ESF 01 e 10 na ESF 02)
-- ZERO dados clínicos: apenas identificação, endereço e microárea.
-- ----------------------------------------------------------------------------
INSERT INTO pacientes (
  id, unidade_id, equipe_id, nome, data_nascimento, cns, endereco, telefone, microarea
)
VALUES
  -- ESF 01 (10 pacientes)
  ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Ana Souza (Fictício)',        '1998-04-12', '700000000000001', 'Rua das Palmeiras, 110 - Setor Norte',  '(11) 90000-0101', 'Microárea 02'),
  ('44444444-4444-4444-8444-444444444402', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Maria Lúcia (Fictício)',      '1996-09-23', '700000000000002', 'Rua das Palmeiras, 245 - Setor Norte',  '(11) 90000-0102', 'Microárea 02'),
  ('44444444-4444-4444-8444-444444444403', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'José Silva (Fictício)',       '1964-02-10', '700000000000003', 'Av. Brasil Novo, 55 - Setor Norte',     '(11) 90000-0103', 'Microárea 01'),
  ('44444444-4444-4444-8444-444444444404', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'João Alves (Fictício)',       '1949-11-03', '700000000000004', 'Rua Ipê Amarelo, 88 - Setor Norte',     '(11) 90000-0104', 'Microárea 01'),
  ('44444444-4444-4444-8444-444444444405', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Miguel Santos (Fictício)',    '2024-05-15', NULL,              'Rua Acácias, 32 - Setor Norte',         '(11) 90000-0105', 'Microárea 02'),
  ('44444444-4444-4444-8444-444444444406', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Davi Sousa (Fictício)',       '2025-01-20', NULL,              'Rua Acácias, 74 - Setor Norte',         '(11) 90000-0106', 'Microárea 02'),
  ('44444444-4444-4444-8444-444444444407', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Sebastião Gomes (Fictício)',  '1947-07-19', '700000000000007', 'Travessa da Paz, 14 - Setor Norte',     '(11) 90000-0107', 'Microárea 01'),
  ('44444444-4444-4444-8444-444444444408', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Terezinha Cardoso (Fictício)','1952-03-28', '700000000000008', 'Rua das Hortênsias, 190 - Setor Norte', '(11) 90000-0108', 'Microárea 02'),
  ('44444444-4444-4444-8444-444444444409', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Sônia Duarte (Fictício)',     '1961-12-09', '700000000000009', 'Av. Brasil Novo, 302 - Setor Norte',    '(11) 90000-0109', 'Microárea 01'),
  ('44444444-4444-4444-8444-444444444410', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'Lourdes Nogueira (Fictício)','1942-08-30', '700000000000010', 'Rua das Palmeiras, 408 - Setor Norte',  '(11) 90000-0110', 'Microárea 02'),

  -- ESF 02 (10 pacientes)
  ('44444444-4444-4444-8444-444444444411', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Antônio Ferreira (Fictício)', '1967-06-14', '700000000000011', 'Rua dos Cedros, 25 - Setor Sul',        '(11) 90000-0201', 'Microárea 03'),
  ('44444444-4444-4444-8444-444444444412', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Juliana Costa (Fictício)',    '2003-01-11', '700000000000012', 'Rua dos Cedros, 98 - Setor Sul',        '(11) 90000-0202', 'Microárea 03'),
  ('44444444-4444-4444-8444-444444444413', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Rosa Martins (Fictício)',     '1971-10-05', '700000000000013', 'Rua das Laranjeiras, 61 - Setor Sul',   '(11) 90000-0203', 'Microárea 04'),
  ('44444444-4444-4444-8444-444444444414', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Manoel Pereira (Fictício)',   '1944-05-27', '700000000000014', 'Rua das Laranjeiras, 140 - Setor Sul',  '(11) 90000-0204', 'Microárea 04'),
  ('44444444-4444-4444-8444-444444444415', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Geraldo Teixeira (Fictício)', '1954-09-18', '700000000000015', 'Av. Horizonte, 412 - Setor Sul',        '(11) 90000-0205', 'Microárea 04'),
  ('44444444-4444-4444-8444-444444444416', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Helena Rocha (Fictício)',     '2022-02-04', NULL,              'Av. Horizonte, 510 - Setor Sul',        '(11) 90000-0206', 'Microárea 03'),
  ('44444444-4444-4444-8444-444444444417', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Carlos Lima (Fictício)',      '1976-08-21', '700000000000017', 'Rua Jacarandá, 33 - Setor Sul',         '(11) 90000-0207', 'Microárea 03'),
  ('44444444-4444-4444-8444-444444444418', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Patrícia Moura (Fictício)',   '1991-11-16', '700000000000018', 'Rua Jacarandá, 87 - Setor Sul',         '(11) 90000-0208', 'Microárea 04'),
  ('44444444-4444-4444-8444-444444444419', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Pedro Henrique (Fictício)',   '2023-07-09', NULL,              'Rua dos Flamboyants, 19 - Setor Sul',   '(11) 90000-0209', 'Microárea 03'),
  ('44444444-4444-4444-8444-444444444420', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222202', 'Francisca Dias (Fictício)',   '1950-12-01', '700000000000020', 'Rua dos Flamboyants, 102 - Setor Sul',  '(11) 90000-0210', 'Microárea 04')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. DEMANDAS INICIAIS (6 Demandas logísticas — ESF 01 e ESF 02)
-- Categorias estritamente da lista fechada e obs_operacional <= 200 chars.
-- ----------------------------------------------------------------------------
INSERT INTO demandas (
  id, paciente_id, unidade_id, equipe_id, criado_por_id, responsavel_id,
  categoria, prioridade, status, data_prevista, obs_operacional
)
VALUES
  -- ESF 01
  (
    '55555555-5555-4555-8555-555555555501',
    '44444444-4444-4444-8444-444444444402',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333305', -- ACS Carla
    '33333333-3333-4333-8333-333333333303', -- Enf. Camila
    'Puerperio',
    'Urgente',
    'Recebida',
    CURRENT_DATE,
    'Portão azul nos fundos; familiar disponível no período da manhã.'
  ),
  (
    '55555555-5555-4555-8555-555555555502',
    '44444444-4444-4444-8444-444444444404',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333303', -- Enf. Camila
    '33333333-3333-4333-8333-333333333305', -- ACS Carla
    'Acamado',
    'Urgente',
    'Em_Andamento',
    CURRENT_DATE,
    'Confirmar presença do cuidador antes das 09h para visita domiciliar.'
  ),
  (
    '55555555-5555-4555-8555-555555555503',
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333303',
    '33333333-3333-4333-8333-333333333303',
    'Pre_Natal',
    'Atencao',
    'Recebida',
    CURRENT_DATE + INTERVAL '1 day',
    'Lembrar paciente de levar caderneta e documento na consulta das 08h.'
  ),
  (
    '55555555-5555-4555-8555-555555555504',
    '44444444-4444-4444-8444-444444444406',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222201',
    '33333333-3333-4333-8333-333333333305',
    '33333333-3333-4333-8333-333333333303',
    'Vacinacao',
    'Rotina',
    'Recebida',
    CURRENT_DATE + INTERVAL '2 days',
    'Responsável prefere comparecer à sala de vacinas no período da tarde.'
  ),

  -- ESF 02
  (
    '55555555-5555-4555-8555-555555555505',
    '44444444-4444-4444-8444-444444444413',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    '33333333-3333-4333-8333-333333333302', -- Dr. Marcelo
    '33333333-3333-4333-8333-333333333304', -- Téc. Beatriz
    'Curativo',
    'Atencao',
    'Em_Andamento',
    CURRENT_DATE + INTERVAL '1 day',
    'Levar kit de curativo domiciliar; casa de esquina próxima à praça.'
  ),
  (
    '55555555-5555-4555-8555-555555555506',
    '44444444-4444-4444-8444-444444444417',
    '11111111-1111-4111-8111-111111111101',
    '22222222-2222-4222-8222-222222222202',
    '33333333-3333-4333-8333-333333333302',
    '33333333-3333-4333-8333-333333333302',
    'Busca_Ativa',
    'Programado',
    'Recebida',
    CURRENT_DATE + INTERVAL '3 days',
    'Tentar contato telefônico antes de deslocar equipe ao endereço.'
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. LOGS DE AUDITORIA INICIAIS (Append-only — só insere se tabela estiver vazia)
-- ----------------------------------------------------------------------------
INSERT INTO logs_auditoria (profissional_id, acao, tabela, registro_id, ip)
SELECT
  '33333333-3333-4333-8333-333333333301',
  'CRIACAO'::acao_auditoria,
  'unidades',
  '11111111-1111-4111-8111-111111111101',
  '127.0.0.1'::inet
WHERE NOT EXISTS (SELECT 1 FROM logs_auditoria);

COMMIT;
