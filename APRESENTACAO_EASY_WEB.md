# Apresentacao do Projeto Easy Web

Deck em formato Markdown, preparado para apresentacao do frontend. Cada bloco separado por `---` representa um slide.

---

## 1. Easy Web

Sistema web para gestao comercial e operacional de propostas.

- Centraliza clientes, equipamentos, fabricantes, servicos, usuarios e propostas.
- Conecta o time comercial, engenharia e administracao em um unico painel.
- Usa dados reais do backend por API REST.

Notas do apresentador:
Abrir explicando que o Easy Web nao e apenas uma tela de cadastro. Ele organiza o ciclo da proposta, desde a configuracao do catalogo ate a aprovacao ou reprovacao.

---

## 2. Problema Que O Projeto Resolve

Processos de proposta costumam ficar espalhados entre planilhas, mensagens e cadastros manuais.

- Dificuldade para manter catalogo tecnico atualizado.
- Pouca visibilidade sobre valores, status e responsaveis.
- Retrabalho para montar propostas com cliente, equipamento e servico.
- Falta de uma trilha clara para aprovacao ou reprovacao.

Mensagem central:
O projeto reduz dispersao operacional e cria uma fonte unica de verdade para propostas.

---

## 3. Proposta De Valor

O Easy Web entrega um painel objetivo para operar o funil de propostas.

- Login seguro por email ou CPF.
- Dashboard com indicadores operacionais.
- CRUD de clientes, usuarios, equipamentos, fabricantes e servicos.
- Criacao de propostas a partir de catalogo ativo.
- Consulta, aprovacao, reprovacao e exclusao de propostas.

Resultado esperado:
Mais velocidade para emitir propostas e mais controle sobre o que ja foi emitido.

---

## 4. Publico-Alvo E Perfis

O sistema atende diferentes papeis internos.

- Admin: acompanha painel, usuarios e cadastros estruturais.
- Comercial: cria e acompanha propostas.
- Engenheiro: apoia catalogo tecnico e escopo dos servicos.

Observacao:
O frontend ja trabalha com perfis `Admin`, `Comercial` e `Engenheiro`, mesmo que as regras finas de permissao dependam do backend.

---

## 5. Mapa De Navegacao

Rotas principais do frontend:

- `/`: login.
- `/propostas`: criacao de nova proposta.
- `/propostas/:id`: detalhe da proposta para visualizacao e status.
- `/admin`: dashboard administrativo.
- `/admin/propostas`: listagem e busca de propostas.
- `/admin/clientes`: gestao de clientes.
- `/admin/equipamentos`: gestao de equipamentos e fabricantes.
- `/admin/usuarios`: gestao de usuarios.

Notas:
Mostrar que ha duas experiencias: area operacional de proposta e area administrativa.

---

## 6. Fluxo De Uso Principal

Fluxo recomendado para demonstracao:

1. Usuario acessa o sistema com email/CPF e senha.
2. Admin cadastra clientes, fabricantes, equipamentos e servicos.
3. Comercial cria uma nova proposta escolhendo cliente e servicos.
4. Sistema calcula o total automaticamente.
5. Usuario consulta os detalhes da proposta.
6. Proposta e aprovada ou reprovada.
7. Dashboard reflete os indicadores atualizados.

Ponto forte:
O fluxo conecta cadastro, catalogo e decisao comercial em uma jornada curta.

---

## 7. Dashboard Administrativo

O painel principal consolida a operacao.

- Valor total em propostas.
- Total de propostas emitidas.
- Total de clientes.
- Equipamentos ativos versus total cadastrado.
- Distribuicao por status: emitida, aprovada e reprovada.
- Status da API, ambiente, versao, banco e quantidade de servicos.

Mensagem:
O dashboard funciona como uma visao rapida de saude comercial e tecnica.

---

## 8. Criacao De Propostas

A tela de nova proposta guia o usuario em duas etapas.

- Selecionar cliente cadastrado.
- Escolher servicos do catalogo.
- Ver resumo lateral com itens selecionados.
- Calcular total em BRL.
- Criar a proposta no backend e abrir o detalhe automaticamente.

Destaque:
O catalogo usa apenas equipamentos ativos, reduzindo risco de vender servicos descontinuados.

---

## 9. Detalhe E Status Da Proposta

A tela de detalhes mostra a proposta pronta para decisao.

- ID curto da proposta.
- Data de emissao.
- Responsavel.
- Dados do cliente.
- Lista de servicos, equipamentos, fabricantes, tipo, prazo e valor.
- Acoes de aprovar ou reprovar.

Status tratados:
`Emitida`, `Aprovada` e `Reprovada`.

---

## 10. Cadastros Administrativos

O admin consegue manter as bases que sustentam as propostas.

- Clientes: criar, editar, excluir e buscar por dados cadastrais.
- Equipamentos: listar, buscar, editar, ativar/desativar e excluir.
- Fabricantes: criar, renomear e excluir durante o cadastro de equipamento.
- Servicos: criar, editar e excluir vinculados ao equipamento.
- Usuarios: criar, editar, remover e classificar por perfil.

Mensagem:
O projeto evita que a criacao de proposta dependa de dados soltos ou digitacao repetitiva.

---

## 11. Arquitetura Frontend

Stack principal:

- React 18 com TypeScript.
- Vite como bundler e servidor de desenvolvimento.
- React Router DOM para rotas.
- Tailwind CSS e shadcn/ui para interface.
- Radix UI para componentes acessiveis.
- Lucide React para icones.
- Vitest e Playwright disponiveis para testes.

Estrutura:
`src/pages` concentra telas, `src/components` layouts e UI, `src/lib` clientes REST e autenticacao.

---

## 12. Integracao Com Backend

A camada `src/lib/catalog.ts` concentra contratos REST.

Dominios integrados:

- Health e status do sistema.
- Autenticacao e refresh token.
- Clientes.
- Fabricantes.
- Equipamentos.
- Servicos.
- Propostas.
- Usuarios.

Detalhe tecnico:
O Vite redireciona chamadas `/api` para `http://localhost:5000` no desenvolvimento.

---

## 13. Autenticacao E Sessao

O frontend possui uma camada propria para sessao.

- Login por email/senha ou CPF/senha.
- Token JWT enviado via `Authorization: Bearer`.
- Refresh token automatico quando a API retorna `401`.
- Persistencia em `localStorage` ou `sessionStorage`.
- Protecao de rotas autenticadas com `ProtectedRoute`.

Mensagem:
A navegacao principal so fica acessivel apos autenticacao.

---

## 14. Experiencia Do Usuario

A interface segue um estilo administrativo limpo.

- Sidebar fixa no painel admin.
- Top bar com usuario autenticado e saida rapida.
- Tabelas escaneaveis para dados operacionais.
- Badges de status para leitura rapida.
- Busca local nas listas principais.
- Estados de carregamento, erro e sucesso.

Ponto de apresentacao:
O design e mais utilitario que promocional, adequado a uso recorrente por equipe interna.

---

## 15. Qualidade E Manutencao

Pontos que ajudam a evolucao do projeto:

- TypeScript define contratos de dados.
- Cliente REST centralizado reduz duplicacao.
- Layouts compartilhados para area logada e admin.
- Helpers de formatacao para moeda, status e tipo de servico.
- Scripts de build, lint e testes ja configurados.

Comandos relevantes:

```bash
npm run dev
npm run build
npm run lint
npm test
```

---

## 16. Limitacoes Conhecidas

Pontos mapeados no frontend e no README:

- Backend ainda nao retorna validade, numero sequencial, condicao de pagamento, impostos ou URL de PDF para propostas.
- Exclusoes podem ser bloqueadas quando ha vinculos no backend.
- Algumas telas enriquecem dados buscando cliente, usuario, equipamento, fabricante e servico em rotas separadas.
- Regras finas de permissao por perfil ainda podem ser aprofundadas.

Como posicionar:
Sao limitacoes claras, nao bloqueios para demonstrar o valor central do produto.

---

## 17. Roadmap Sugerido

Proximos passos naturais:

- Geracao ou upload de PDF da proposta.
- Numero sequencial e validade comercial.
- Condicoes de pagamento, impostos e observacoes.
- Permissoes por perfil no frontend.
- Paginacao real nas tabelas.
- Filtros avancados por status, cliente e periodo.
- Testes automatizados dos fluxos criticos.

Mensagem:
O projeto ja tem uma base consistente; o roadmap amplia formalizacao comercial e escala operacional.

---

## 18. Roteiro De Demo

Sequencia curta para apresentar ao vivo:

1. Login no sistema.
2. Abrir dashboard e explicar indicadores.
3. Abrir clientes e mostrar busca/cadastro.
4. Abrir equipamentos e mostrar status ativo/inativo.
5. Criar uma nova proposta.
6. Abrir detalhe da proposta.
7. Aprovar ou reprovar.
8. Voltar ao dashboard para reforcar controle operacional.

Tempo estimado:
8 a 12 minutos.

---

## 19. Mensagem Final

O Easy Web organiza o ciclo de propostas em uma experiencia unica.

- Menos retrabalho.
- Mais padronizacao.
- Mais visibilidade.
- Mais seguranca operacional.

Frase de fechamento:
O frontend transforma os dados do backend em uma ferramenta de trabalho clara para vender, acompanhar e decidir propostas.
