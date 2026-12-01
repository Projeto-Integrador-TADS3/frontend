# EASY — Front-end Web

Aplicação web do **EASY**, sistema de gestão comercial e técnica de propostas para laboratórios de calibração e ensaios. Reúne o cadastro técnico (equipamentos, serviços e análises críticas), a gestão de clientes, a montagem e o acompanhamento de propostas e painéis gerenciais dedicados a cada perfil de usuário.

O código da aplicação fica em `easy-web/`.

## Sumário

- [Tecnologias](#tecnologias)
- [Como executar](#como-executar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Scripts](#scripts)
- [Perfis de acesso](#perfis-de-acesso)
- [Rotas](#rotas)
- [Integração com a API](#integração-com-a-api)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Deploy](#deploy)
- [Limitações conhecidas](#limitações-conhecidas)

## Tecnologias

| Área | Tecnologia |
| --- | --- |
| Base | React 18, TypeScript, Vite |
| Roteamento | React Router DOM 6 (`BrowserRouter`) |
| Dados | TanStack React Query 5 |
| Tempo real | `@microsoft/signalr` |
| Interface | Tailwind CSS, shadcn/ui, Radix UI, Lucide |
| Gráficos | Recharts |
| Qualidade | Vitest, ESLint, TypeScript |

## Como executar

Pré-requisitos: Node.js 22 e a API do EASY rodando em `http://localhost:5000` (veja o README do backend).

```bash
cd easy-web
npm install
npm run dev
```

A aplicação abre em `http://localhost:8080`. Em desenvolvimento, o Vite encaminha `/api` (REST) e `/hubs` (tempo real) para `http://localhost:5000`, então não é preciso configurar CORS.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `VITE_API_URL` | Em produção | Endereço público da API, sem barra no final (ex.: `https://api.easy.com.br`). Vazio usa o mesmo domínio do front, o que em desenvolvimento aciona o proxy do Vite. |

Crie um arquivo `easy-web/.env.local` para valores locais. Ele não deve ser versionado.

## Scripts

Execute dentro de `easy-web/`.

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento com recarga automática. |
| `npm run build` | Build de produção em `dist/`. |
| `npm run preview` | Serve o build localmente para conferência. |
| `npm test` | Executa os testes unitários (Vitest). |
| `npm run test:watch` | Testes em modo contínuo durante o desenvolvimento. |
| `npm run lint` | Análise estática com ESLint. |
| `npx tsc -p tsconfig.app.json --noEmit` | Verificação de tipos. |

## Perfis de acesso

O menu e as ações se adaptam ao perfil do usuário. A API aplica as mesmas regras, então a interface nunca é a única barreira.

| Perfil | Vê valores | Principais permissões |
| --- | --- | --- |
| **Admin** | Sim | Tudo, inclusive usuários, histórico de auditoria e desempenho da equipe. |
| **Comercial** | Sim | Clientes, fabricantes, criação e revisão de propostas, aprovação, link para o cliente e painel comercial. |
| **Engenheiro** | **Não** | Catálogo técnico, etapa de execução das propostas e painel de engenharia. |

O engenheiro nunca vê preços: a API não envia os campos de valor, e as telas usam o hook `useCanSeePrices()` para não exibir colunas, cartões ou gráficos de valor.

## Rotas

### Públicas

| Rota | Tela | Descrição |
| --- | --- | --- |
| `/` | Login | Acesso por e-mail ou CPF e senha. |
| `/p/:token` | Proposta do cliente | Aberta pelo link enviado ao cliente. Mostra a proposta com os valores, sem a composição interna de custos, e permite aprovar ou reprovar sem login. O link expira em 30 dias e deixa de aceitar resposta se a proposta for revisada. |

### Área logada

| Rota | Tela | Acesso | Descrição |
| --- | --- | --- | --- |
| `/admin` | Painel | Todos | Painel do perfil. O Admin alterna entre Comercial e Engenharia. |
| `/admin/propostas` | Propostas | Todos | Lista com filtros (período, mês, cliente, responsável, status, etapa e busca), ordenação, paginação, totais e exportação para Excel. Os filtros ficam na URL, então o link pode ser compartilhado. |
| `/admin/propostas/:id` | Detalhe da proposta | Todos | Dados congelados da proposta, revisões, linha do tempo e etapa. Aprovar, revisar e gerar o link do cliente são ações do Comercial e do Admin. |
| `/propostas` | Nova proposta | Comercial, Admin | Montagem por itens: equipamento, tecnologia, quantidades e serviços. A seção "Textos e cláusulas do documento" (fechada por padrão, também na janela de nova revisão) ajusta os textos só daquela proposta; erros de preenchimento aparecem como avisos (toasts) e apontam o primeiro campo a corrigir. |
| `/admin/clientes` | Clientes | Todos (edição: Comercial, Admin) | Cadastro completo de clientes e contatos. |
| `/admin/clientes/:id` | Visão do cliente | Todos | Cadastro, contatos, indicadores e propostas com status em tempo real. |
| `/admin/equipamentos` | Equipamentos | Todos | Equipamentos com várias tecnologias, fotos e histórico de versões. |
| `/admin/servicos` | Serviços | Todos (preços: Comercial, Admin) | Serviços por equipamento. |
| `/admin/analises-criticas` | Análises críticas | Todos | Análises com horas de engenheiro e de técnico. |
| `/admin/fabricantes` | Fabricantes | Comercial, Admin | Cadastro de fabricantes. |
| `/admin/usuarios` | Usuários | Admin | Gestão e cadastro de usuários. |
| `/admin/historico` | Histórico | Admin | Log de auditoria de alterações. |

## Integração com a API

- **Camada única de acesso:** todas as chamadas REST ficam em `src/lib/catalog.ts`. Telas e componentes não chamam `fetch` diretamente.
- **Autenticação:** `src/lib/auth.ts` gerencia o token JWT e o refresh token, e repete automaticamente a requisição após renovar a sessão. Ao entrar ou sair, o cache de dados é descartado.
- **Tempo real:** `src/hooks/use-proposal-live-updates.ts` conecta ao hub SignalR `/hubs/proposals`. A cada evento `proposalChanged`, atualiza listas, painéis, detalhes e a visão do cliente. Se o hub estiver indisponível, as telas atualizam sozinhas a cada 30 segundos.
- **Contratos:** a documentação completa dos endpoints fica no Swagger da API (`/swagger`, disponível em ambiente de desenvolvimento).

## Estrutura do projeto

```text
easy-web/src/
├── components/
│   ├── ui/              # Componentes base (shadcn/ui)
│   ├── client/          # Formulário e gráficos de cliente
│   ├── dashboard/       # Painéis comercial e de engenharia
│   ├── filters/         # Barra de filtros compartilhada
│   ├── proposal/        # Detalhe, revisões, itens e link da proposta
│   └── ...              # Layout, proteção de rotas, histórico de versões
├── contexts/            # Sessão do usuário
├── hooks/               # Permissões de preço, filtros na URL, tempo real
├── lib/
│   ├── catalog.ts       # Cliente da API (tipos e chamadas)
│   ├── auth.ts          # Sessão, JWT e refresh token
│   ├── proposal-filters.ts  # Filtros de período e conversão para a API
│   ├── query-keys.ts    # Chaves de cache do React Query
│   └── roles.ts         # Perfis e permissões
├── pages/               # Telas (área logada em pages/admin)
└── App.tsx              # Rotas e providers
```

## Deploy

O `Dockerfile` gera o build com Node e serve os arquivos estáticos com Nginx (`nginx.conf`), que também encaminha `/api` e `/hubs` (WebSocket) para a API e devolve o `index.html` em qualquer outra rota. Links antigos no formato `/#/rota` são redirecionados para `/rota`. Defina `VITE_API_URL` no momento do build. Na API, inclua o domínio do front em `Cors__AllowedOrigins`.

## Limitações conhecidas

- **Proposta comercial:** o PDF é gerado pelo navegador ("Salvar como PDF" na impressão) a partir da página do documento; não há envio por e-mail nem impostos discriminados. A validade aparece no documento, mas não expira a proposta sozinha.
- **Exclusões:** fabricantes, equipamentos, serviços e clientes com vínculos não podem ser excluídos. Equipamentos devem ser desativados.
- **Testes de interface:** os testes unitários cobrem a lógica de filtros, períodos, comparação entre períodos e permissões (`src/lib/__tests__`). Ainda não há testes de componentes ou de navegação. As regras de acesso e de valores também são validadas pelos testes ponta a ponta da API.
