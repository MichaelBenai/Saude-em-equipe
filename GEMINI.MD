# Contexto e Regras do Projeto — App de Demandas de Saúde (SUS)

Este projeto é um aplicativo para organização de demandas e visitas domiciliares de equipes da Atenção Primária à Saúde (UBS / Secretaria Municipal de Saúde).

## Instrução de Leitura Obrigatória
Antes de criar ou alterar qualquer estrutura de banco de dados, endpoint de API, autenticação, permissão ou tela que manipule dados de pacientes ou profissionais, **leia obrigatoriamente o arquivo `docs/ARQUITETURA_LGPD.md`** para seguir o modelo de dados, o escopo do piloto e os requisitos de produção.

## Regras Inegociáveis de Dados e LGPD (Aplicar em TODO código)
1. **Não é Prontuário Eletrônico:** Nunca crie campos de texto livre para diagnósticos, evolução clínica ou exames. Use apenas categorias fechadas de demanda (ex: Puerpério, Acamado, Curativo, Pré-natal, Busca Ativa).
2. **Isolamento Estrito por Equipe:** Todo paciente e demanda pertence obrigatoriamente a uma `unidade_id` e uma `equipe_id`. Toda consulta no backend DEVE filtrar pelo `equipe_id` do profissional autenticado (exceto perfil `Gestor`).
3. **Acesso Fechado (RBAC):** Não existe cadastro público. Perfis permitidos: `Gestor`, `Medico`, `Enfermeiro`, `Tecnico`, `ACS`. Valide permissões sempre no backend via middleware.
4. **Soft Delete para Profissionais:** Nunca delete fisicamente um registro da tabela `profissionais`. Use `ativo = false` e `data_desligamento` para preservar o histórico de auditoria.
5. **Auditoria Imutável (Append-Only):** Toda leitura de ficha de paciente, criação, edição ou exclusão de demanda deve gravar um registro na tabela `logs_auditoria`. Nunca crie rotas de `UPDATE` ou `DELETE` para logs.
6. **Segurança Básica:**
   - Senhas sempre com hash forte (`Argon2` ou `bcrypt`).
   - Nunca trafegar dados sensíveis na URL (query params).
   - Nunca salvar listas de pacientes em texto puro no `localStorage` do navegador.
   - Sempre exigir aceite do Termo de Confidencialidade (`aceitou_termo_em`) no primeiro acesso.

## Estilo de Resposta
O desenvolvedor está aprendendo a trabalhar com arquitetura de dados e LGPD. Sempre que criar tabelas, consultas SQL, migrations ou middlewares de segurança, explique de forma direta e passo a passo o que foi feito e qual risco aquilo evita.