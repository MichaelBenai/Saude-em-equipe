# Saúde em Equipe (UBS)

Aplicativo multiplataforma (**Android, iOS e Web**) desenvolvido em **React Native + Expo + TypeScript** para organização do cuidado e comunicação de equipes de Atenção Primária à Saúde (UBS).

## Funcionalidades da v1.0.0

- **Painel Inicial**: saudação ao profissional, total de pacientes cadastrados, demandas pendentes, agenda do dia, central de notificações, relatórios e acesso rápido em grade.
- **Acompanhamento por Grupos**: categorias prioritárias (*Gestantes e puérperas, Hipertensos e diabéticos, Visitas dos ACS, Crianças e vacinação, Idosos, Pacientes acamados*) com busca em tempo real e cadastro de pacientes por grupo.
- **Lembretes e Avisos**: abas *Pendentes / Concluídos*, filtros de prioridade (*Urgente, Atenção, Programado*), antecedência personalizada, conclusão por checkbox e criação de novos lembretes.
- **Demandas do ACS**: fluxo completo *ACS ↔ Enfermagem* com abas *Recebidas / Em andamento / Resolvidas*, registro de retorno da enfermagem e cadastro de novas demandas.
- **Agenda, Relatórios e Equipe**: controle de consultas/visitas, indicadores de cobertura da UBS e mural interno de comunicação.
- **Persistência local**: os dados são salvos automaticamente no aparelho (`AsyncStorage`) e há botão em **Mais** para restaurar os dados fictícios de demonstração.

## Como executar

```bash
# Instalar dependências
npm install

# Rodar no celular (Android/iOS) com o app Expo Go
npm start

# Abrir diretamente no navegador
npm run web
```

## Arquitetura pensada para manutenção fácil

```text
src/
├── theme/       # Cores, espaçamentos e sombras globais
├── types/       # Modelos TypeScript fortemente tipados
├── data/        # Dados fictícios iniciais (UBS Boa Esperança)
├── services/    # Camada de persistência (fácil trocar por Supabase/API)
├── context/     # Estado global reativo da aplicação
├── components/  # Componentes reutilizáveis (Header, Logo, Badges, Abas)
├── navigation/  # Tabs inferiores + rotas em pilha
└── screens/     # Telas modulares independentes
```
