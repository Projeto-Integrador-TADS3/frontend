# frontend-web

Front-end web da aplicação **Easy Web**, construído com React + TypeScript, Vite, Tailwind CSS e shadcn/ui.

## Stack

- **React 18** + **TypeScript**
- **Vite** (bundler)
- **React Router DOM** (roteamento)
- **TanStack React Query** (gerenciamento de state/data fetching)
- **React Hook Form** + **Zod** (validação de formulários)
- **Tailwind CSS** + **shadcn/ui** (UI, construída sobre Radix UI)
- **Recharts** (gráficos/dashboards)
- **Vitest** (testes unitários) + **Playwright** (testes e2e)

## Estrutura do Projeto

```
easy-web/
├── src/
│   ├── assets/                  # Imagens e recursos estáticos
│   ├── components/
│   │   ├── ui/                  # Componentes shadcn/ui (50+ componentes)
│   │   ├── AdminLayout.tsx      # Shell do painel admin (sidebar + topbar + conteúdo)
│   │   ├── AppHeader.tsx        # Header público (logo, navegação, busca, avatar)
│   │   └── NavLink.tsx          # Wrapper NavLink com active/pending classes
│   ├── hooks/                   # Hooks customizados (use-mobile, use-toast)
│   ├── lib/
│   │   └── utils.ts             # Utilitários (função cn para Tailwind)
│   ├── pages/                   # Páginas da aplicação
│   │   ├── admin/               # Páginas do painel admin
│   │   ├── Index.tsx            # Login (email, senha, "lembrar-me", criar conta)
│   │   ├── CriarConta.tsx       # Registro (nome, email, senha, confirmação)
│   │   ├── NovaProposta.tsx     # Formulário de proposta de serviço
│   │   ├── PropostaDetalhes.tsx # Visualização de proposta (sem admin layout)
│   │   └── NotFound.tsx         # 404
│   ├── App.tsx                  # Provider setup + rotas
│   ├── main.tsx                 # Entry point (ReactDOM.createRoot)
│   └── index.css                # Estilos globais / Tailwind
├── components.json               # Config do shadcn/ui
├── tailwind.config.ts            # Config do Tailwind CSS
├── postcss.config.cjs            # PostCSS (Tailwind + Autoprefixer)
├── vite.config.ts                # Vite (plugins, aliases, server)
├── tsconfig.json                 # TypeScript (refs: app, node)
└── eslint.config.js              # ESLint config
```

## Rotas

### Públicas
| Rota | Página | Descrição |
|------|--------|-----------|
| `/` | `Index.tsx` | Login — email, senha, checkbox "lembrar-me", link para criar conta |
| `/criar-conta` | `CriarConta.tsx` | Registro de nova conta — nome, email, senha, confirmação |
| `/propostas` | `NovaProposta.tsx` | Criar proposta — selecionar cliente, adicionar serviços, resumo de preços, gerar PDF |
| `/propostas/:id` | `PropostaDetalhes.tsx` | Detalhes da proposta — info do cliente, itens, totais, aprovar/rejeitar |

### Admin (painel com sidebar)
| Rota | Página | Descrição |
|------|--------|-----------|
| `/admin` | `Dashboard.tsx` | Dashboard — KPIs, gráfico de conversão, atividade recente, propostas abertas |
| `/admin/propostas` | `PropostaAdmin.tsx` | Detalhes da proposta (dentro do layout admin) |
| `/admin/usuarios` | `Usuarios.tsx` | Gestão de usuários — tabela com nome, email, cargo, edição/exclusão |
| `/admin/clientes` | `Clientes.tsx` | Gestão de clientes (placeholder — duplicata de Usuarios, pendente refatoração) |
| `/admin/equipamentos` | `Equipamentos.tsx` | Inventário de equipamentos — busca, status, CRUD, paginação |
| `/admin/equipamentos/novo` | `CadastrarEquipamento.tsx` | Cadastrar equipamento — identificação, especificações, data, valor, observações, foto |

## Componentes de Layout

- **`AdminLayout.tsx`** — Shell com sidebar (link para Dashboard, Propostas, Clientes, Equipamentos, Manutenção, Usuários, Configurações), topbar (busca, notificações, avatar), área de conteúdo.
- **`AppHeader.tsx`** — Header público (logo, navegação para Dashboard/Clientes/Propostas/Catálogo, busca, notificações, avatar).
- **`NavLink.tsx`** — Wrapper do `NavLink` do React Router com suporte a `activeClassName` e `pendingClassName`.

## Componentes UI (shadcn/ui)

Biblioteca de 50+ componentes baseados em Radix UI: accordions, dialogs, modals, dropdowns, forms, tables, tabs, toasts (Sonner + Toaster), tooltips, carousels, charts, entre outros. Localizados em `src/components/ui/`.

## Scripts

Dentro do diretório `easy-web/`:

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Iniciar dev server (`:8080`, hot reload) |
| `npm run build` | Build de produção |
| `npm run build:dev` | Build com mode development |
| `npm run preview` | Preview do build de produção |
| `npm run lint` | ESLint |
| `npm test` | Vitest (uma vez) |
| `npm run test:watch` | Vitest (watch mode) |

## Observações / Pendências

- **`Clientes.tsx`** é uma cópia de `Usuarios.tsx` atualmente, com título "Gestão de Usuários". Precisa ser refatorada para ser uma página de gestão de clientes de verdade.
- O admin layout possui links para **Manutenção** e **Configurações**, mas essas páginas ainda não foram implementadas.
