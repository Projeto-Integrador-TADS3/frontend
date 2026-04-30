# frontend-web

Front-end web da aplicacao **Easy Web**, construido com React, TypeScript, Vite, Tailwind CSS e shadcn/ui. O app consome a API do backend por rotas REST em `/api/*`, usando o proxy do Vite para `http://localhost:5000` durante o desenvolvimento.

## Stack

- React 18 + TypeScript
- Vite
- React Router DOM
- TanStack React Query
- Tailwind CSS + shadcn/ui + Radix UI
- Lucide React
- Recharts
- Vitest
- Playwright
- ESLint

## Estrutura

```text
easy-web/
|-- src/
|   |-- assets/                  # Imagens e recursos estaticos
|   |-- components/
|   |   |-- ui/                  # Componentes shadcn/ui
|   |   |-- AdminLayout.tsx      # Layout do painel admin
|   |   |-- AppHeader.tsx        # Header da area logada
|   |   |-- NavLink.tsx          # NavLink com classes ativas
|   |   `-- ProtectedRoute.tsx   # Guarda de rotas autenticadas
|   |-- contexts/
|   |   `-- AuthContext.tsx      # Sessao, login e logout
|   |-- hooks/                   # Hooks compartilhados
|   |-- lib/
|   |   |-- auth.ts              # Login, refresh token e authFetch
|   |   |-- catalog.ts           # Cliente REST para backend
|   |   `-- utils.ts             # Utilitarios
|   |-- pages/
|   |   |-- admin/               # Telas administrativas
|   |   |-- Index.tsx            # Login
|   |   |-- CriarConta.tsx       # Cadastro de usuario
|   |   |-- NovaProposta.tsx     # Criacao de proposta
|   |   |-- PropostaDetalhes.tsx # Detalhe de proposta
|   |   `-- NotFound.tsx         # 404
|   |-- App.tsx                  # Providers e rotas
|   |-- main.tsx                 # Entry point
|   `-- index.css                # Tailwind e estilos globais
|-- components.json
|-- tailwind.config.ts
|-- vite.config.ts
|-- package.json
`-- eslint.config.js
```

## Rotas

### Autenticacao

| Rota | Pagina | Descricao |
| --- | --- | --- |
| `/` | `Index.tsx` | Login por email/senha ou CPF/senha. Salva sessao e usa refresh token. |
| `/criar-conta` | Redireciona para `/` | Cadastro publico foi desativado na rota publica. |

### Area logada

| Rota | Pagina | Descricao |
| --- | --- | --- |
| `/propostas` | `NovaProposta.tsx` | Cria proposta real com cliente e servicos vindos do backend. |
| `/propostas/:id` | `PropostaDetalhes.tsx` | Exibe proposta por ID, cliente, responsavel, itens, total e aprovar/reprovar. |

### Admin

| Rota | Pagina | Descricao |
| --- | --- | --- |
| `/admin` | `Dashboard.tsx` | Painel com metricas reais de propostas, clientes, equipamentos, servicos e status da API. |
| `/admin/propostas` | `PropostaAdmin.tsx` | Lista propostas reais, com busca e acesso ao detalhe. |
| `/admin/propostas/:id` | `PropostaAdmin.tsx` | Detalhe administrativo da proposta, com aprovar/reprovar. |
| `/admin/clientes` | `Clientes.tsx` | CRUD de clientes usando as rotas do backend. |
| `/admin/equipamentos` | `Equipamentos.tsx` | Lista equipamentos e fabricantes, busca e ativa/desativa equipamento. |
| `/admin/equipamentos/novo` | `CadastrarEquipamento.tsx` | Cria equipamento, fabricante e servico inicial. |
| `/admin/equipamentos/:id` | `CadastrarEquipamento.tsx` | Edita equipamento e servicos vinculados. |
| `/admin/usuarios` | `Usuarios.tsx` | Lista usuarios cadastrados no backend. |
| `/admin/usuarios/novo` | `CriarConta.tsx` | Registra usuario com nome, email, CPF, senha e confirmacao. |

## Integracao com backend

A camada `src/lib/catalog.ts` concentra os contratos REST:

- `GET /api/health/check`
- `GET /api/health/status`
- `POST /api/auth/login`
- `POST /api/auth/login/cpf`
- `POST /api/auth/refresh`
- `POST /api/auth/register`
- `GET /api/clients`
- `GET /api/clients/:id`
- `POST /api/clients`
- `PUT /api/clients/:id`
- `DELETE /api/clients/:id`
- `GET /api/manufacturers`
- `GET /api/manufacturers/:id`
- `POST /api/manufacturers`
- `PUT /api/manufacturers/:id`
- `DELETE /api/manufacturers/:id`
- `GET /api/equipment`
- `GET /api/equipment/:id`
- `POST /api/equipment`
- `PUT /api/equipment/:id`
- `PATCH /api/equipment/:id/toggle`
- `DELETE /api/equipment/:id`
- `GET /api/services`
- `GET /api/services/:id`
- `POST /api/services`
- `PUT /api/services/:id`
- `DELETE /api/services/:id`
- `GET /api/proposals`
- `GET /api/proposals/:id`
- `POST /api/proposals`
- `POST /api/proposals/:id/approve`
- `POST /api/proposals/:id/reject`
- `DELETE /api/proposals/:id`
- `GET /api/users`
- `GET /api/users/:id`

`src/lib/auth.ts` cuida de sessao, token JWT, refresh token, persistencia em `localStorage` ou `sessionStorage` e reenvio automatico de requisicoes apos refresh.

## Scripts

Execute dentro de `frontend/easy-web/`.

| Comando | Descricao |
| --- | --- |
| `npm run dev` | Inicia o Vite em modo desenvolvimento. |
| `npm run build` | Gera build de producao. |
| `npm run build:dev` | Gera build em modo development. |
| `npm run preview` | Serve o build localmente. |
| `npm run lint` | Executa ESLint. |
| `npm test` | Executa Vitest uma vez. |
| `npm run test:watch` | Executa Vitest em watch mode. |

## Desenvolvimento local

1. Instale dependencias:

```bash
npm install
```

2. Suba o backend em `http://localhost:5000`.

3. Rode o frontend:

```bash
npm run dev
```

O Vite esta configurado em `vite.config.ts` para redirecionar chamadas `/api` para `http://localhost:5000`.

## Validacao

Validacoes recentes:

- `npm run build`
- `npm run lint`

O lint pode emitir avisos de Fast Refresh em componentes shadcn/ui que exportam componentes e helpers no mesmo arquivo.

## Limitacoes conhecidas do backend

- Propostas nao retornam validade, numero sequencial, condicao de pagamento, impostos ou URL de PDF.
- Exclusoes de fabricantes, equipamentos, servicos e clientes podem ser bloqueadas quando existem vinculos no backend.
- O front enriquece propostas buscando cliente, usuario, equipamento, fabricante e servico por rotas separadas quando necessario.
