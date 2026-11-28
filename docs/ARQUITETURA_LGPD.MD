# Arquitetura de Dados, LGPD e Roteiro (Piloto e Produção)

## 1. Ciclo de Vida dos Dados (Do Início ao Fim)
Todo dado pessoal e sensível de saúde no sistema deve seguir 5 etapas:
1. **Coleta (Frontend):** Coletar apenas o mínimo necessário (princípio da necessidade). Sem campos abertos para histórico clínico.
2. **Transporte (API):** 100% via HTTPS (TLS). Dados sensíveis trafegam apenas no corpo da requisição (`POST`/`PUT`/`PATCH`), nunca na URL.
3. **Armazenamento (PostgreSQL):** Senhas com hash (`Argon2`/`bcrypt`). Todo registro de paciente e demanda deve conter `unidade_id` e `equipe_id` para isolamento.
4. **Acesso e Auditoria:** Validação de sessão, cargo (RBAC) e pertencimento à equipe em todas as rotas + gravação automática em `logs_auditoria`.
5. **Retenção e Descarte:** Demandas concluídas há mais tempo que o prazo definido pela Secretaria (ex: 12 meses) devem ser arquivadas/anonimizadas, mantendo apenas dados estatísticos.

---

## 2. Modelagem do Banco de Dados (6 Tabelas Centrais)

| Tabela | Colunas Principais | Regras de Segurança / LGPD |
|---|---|---|
| `unidades` | `id`, `nome`, `cnes`, `ativo` | Separa os dados por UBS (Posto de Saúde). |
| `equipes` | `id`, `unidade_id`, `nome`, `ativo` | Barreira principal de isolamento entre equipes. |
| `profissionais` | `id`, `unidade_id`, `equipe_id`, `nome`, `cpf_ou_matricula`, `senha_hash`, `cargo`, `horarios`, `ativo`, `data_desligamento`, `aceitou_termo_em` | **Soft Delete obrigatório** (`ativo = false`). Bloqueia uso até `aceitou_termo_em` ser preenchido. |
| `pacientes` | `id`, `unidade_id`, `equipe_id`, `nome`, `data_nascimento`, `cns` (opcional), `endereco`, `telefone`, `microarea` | **Sem dados clínicos.** Apenas identificação e endereço para visita. |
| `demandas` | `id`, `paciente_id`, `unidade_id`, `equipe_id`, `criado_por_id`, `responsavel_id`, `categoria`, `prioridade`, `status`, `data_prevista`, `obs_operacional` | `categoria` em lista fechada. `obs_operacional` limitada a 200 caracteres apenas para logística. |
| `logs_auditoria` | `id`, `profissional_id`, `acao`, `tabela`, `registro_id`, `ip`, `data_hora_utc` | **Imutável (Append-only).** Apenas `INSERT` permitido. |

---

## 3. Matriz de Permissões (RBAC)
- **Gestor:** Cadastra/desativa profissionais, gerencia equipes e visualiza relatórios numéricos anonimizados.
- **Médico / Enfermeiro:** Cria demandas, define prioridade, atribui responsáveis e conclui atendimentos da própria equipe.
- **Técnico de Enfermagem / ACS:** Visualiza demandas da própria equipe/microárea, atualiza status da visita e registra observação operacional.

---

## 4. Roteiro do App Piloto (MVP — 1 UBS)
**Regra absoluta:** Usar apenas dados fictícios (seed) até a assinatura formal do Termo de Projeto Piloto com a Secretaria Municipal de Saúde.

### Etapa 1: Banco e Seed
- Configurar PostgreSQL (Docker local).
- Criar as 6 tabelas via migrations.
- Criar script de Seed com 1 UBS, 2 Equipes, 5 Profissionais (1 de cada cargo) e 20 Pacientes fictícios.

### Etapa 2: Autenticação e Segurança
- Login fechado (sem tela de cadastro público).
- JWT com expiração curta (30 minutos de inatividade).
- Trava de primeiro acesso exigindo aceite do Termo de Confidencialidade.
- Middleware no backend validando: `ativo = true`, cargo (RBAC) e `equipe_id`.

### Etapa 3: Telas Essenciais
- Painel de Demandas (filtros por status, categoria e prioridade).
- Cadastro rápido de Paciente e Demanda.
- Agenda da Equipe (por data/horário).
- Gestão de Profissionais (exclusivo Gestor, com botão de desativação imediata).

### Etapa 4: Auditoria e Deploy de Teste
- Interceptor/Middleware gravando na tabela `logs_auditoria` todas as ações sensíveis.
- Deploy em ambiente de testes com HTTPS obrigatório.

---

## 5. Roteiro para Produção (Escala Municipal)
Evoluções obrigatórias antes de liberar para várias UBSs com dados reais:

- **Infraestrutura:** Servidores em região Brasil (ex: São Paulo), banco gerenciado com criptografia em repouso (*encryption at rest*) e firewall bloqueando acesso externo direto ao banco.
- **Backups:** Automáticos diários, criptografados e com rotina de teste de restauração.
- **Segurança de Login:** Autenticação em 2 Fatores (2FA) para Gestores e *Rate Limiting* (bloqueio temporário após 5 tentativas inválidas).
- **Modo Offline (se necessário para ACS):** Banco local criptografado (ex: SQLCipher) com limpeza automática no logout.
- **Retenção LGPD:** Rotina automática (*Cron Job*) para anonimização de demandas concluídas após o prazo legal.
- **Relatórios:** Dashboards 100% anonimizados para a Secretaria de Saúde.
- **Monitoramento:** Alertas de erro e detecção de acessos anômalos (ex: leitura em massa de pacientes).
- **Conformidade Jurídica:** Contrato/Termo definindo Prefeitura como Controladora e desenvolvedor como Operador + documentação técnica para apoio ao RIPD do DPO municipal.