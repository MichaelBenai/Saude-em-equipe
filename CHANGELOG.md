# Changelog — Saúde em Equipe (UBS)

Todas as mudanças relevantes deste projeto são documentadas neste arquivo seguindo o padrão [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-11-23

### Adicionado
- Estrutura inicial multiplataforma (Android, iOS e Web) em React Native + Expo + TypeScript.
- Identidade visual completa da plataforma **Saúde em Equipe (UBS)** (paleta azul-escuro, azul royal, branco e cores semânticas por grupo/prioridade).
- **Tela 1 — Painel Inicial**: saudação ao profissional, total de pacientes monitorados, resumo de demandas/agenda, central de notificações e menu em grade 2×3.
- **Tela 2 — Acompanhamento por Grupos**: 6 grupos prioritários da APS (*Gestantes e puérperas, Hipertensos e diabéticos, Visitas dos ACS, Crianças e vacinação, Idosos, Pacientes acamados*), busca em tempo real e cadastro de pacientes por grupo.
- **Tela 3 — Lembretes e Avisos**: abas *Pendentes / Concluídos*, filtro por prioridade, antecedência personalizada, conclusão por checkbox e criação de novos lembretes.
- **Tela 4 — Demandas do ACS**: fluxo *ACS ↔ Enfermagem* com abas *Recebidas / Em andamento / Resolvidas*, registro de retorno da enfermagem e abertura de novas demandas.
- Telas complementares de **Agenda**, **Relatórios e Indicadores**, **Equipe e Comunicação** e **Mais**.
- Persistência local via `AsyncStorage` com camada isolada (`storageService`) e dados fictícios de demonstração restauráveis.
