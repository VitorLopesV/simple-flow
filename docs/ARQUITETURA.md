# Arquitetura e decisões técnicas

Detalhes de implementação do frontend. Para visão geral do projeto e instruções de uso, veja o
[README](../README.md).

---

## 🧭 Páginas

| Rota                | Conteúdo                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `/pages/dashboard`  | Cards totalizadores, gráfico de barras Entradas × Saídas (6 meses), rosca de gastos por categoria, últimas transações e comprometimento da renda |
| `/pages/entradas`   | Listagem por período, filtro por categoria, busca, paginação, criar/editar/excluir e total do mês  |
| `/pages/saidas`     | Idem entradas + filtro por status (Pago/Pendente) e forma de pagamento; a fatura de cada cartão entra como uma saída só de leitura (editável na aba Cartões) |
| `/pages/cartoes`    | Cartões cadastrados, uso do limite, fatura da competência, lançamento/edição/remoção de débitos do cartão e baixa de pagamento |

O mês selecionado é global (store `period`) e se mantém ao navegar entre as páginas.

---

## 🏗️ Arquitetura do frontend

```
src/
├── assets/            # main.css: design tokens (oklch), temas escuro e claro, base layer
├── components/
│   ├── common/        # átomos/moléculas: BaseButton, BaseInput, BaseModal, CurrencyInput...
│   ├── features/      # organismos de domínio: TransactionForm, TransactionList,
│   │                  # CategoryFilter, MonthPicker, SummaryCard, StatisticsChart,
│   │                  # CreditCardItem, CreditCardForm, InvoiceDetails
│   └── layouts/       # AppLayout, AppHeader, AppSidebar, PageLayout
├── composables/       # useTheme, useNotify, useFolderPreference, useRowSelection...
├── pages/             # Dashboard, Incomes, Expenses, CreditCards, NotFound
├── router/            # rotas com lazy loading, títulos por rota e guarda de autenticação
├── services/          # auth/income/expense/creditCard/category/dashboard + http (Axios)
│   │                  # + mappers (JSON da API em português ⇄ tipos em inglês)
│   └── mock/          # base em memória gerada com faker (import dinâmico)
├── stores/            # Pinia: auth, period, category, income, expense, creditCard, dashboard, profile
├── types/             # auth, income, expense, creditCard, category, dashboard, common, dto
├── utils/             # currencyFormatter, dateFormatter, validators, cn
├── App.vue
└── main.ts
```

Fluxo de dados: **página → store (Pinia) → service → mock ou Axios**. Componentes não chamam
serviços diretamente; toda a orquestração (filtros, paginação, loading, erro) fica nas stores.

Todo o código do frontend é em inglês. O contrato da API continua em português: os services
convertem o JSON (`types/dto.ts`) para os tipos de domínio em `services/mappers.ts`, na chamada HTTP.

### Decisões

- **Componentes de UI escritos à mão** no estilo shadcn em vez de instalar shadcn/vue (reka-ui) ou
  PrimeVue — atende ao requisito de não adicionar bibliotecas desnecessárias e mantém controle
  total sobre acessibilidade e tokens de tema.
- **Validação com funções puras** (`utils/validators.ts`) compostas via `compose()`, evitando um
  schema validator extra.
- **Chart.js** com componentes registrados individualmente, isolado em um chunk `charts`.

---

## ♿ Acessibilidade

- Skip link "Pular para o conteúdo" e landmarks (`header`, `nav`, `main`)
- Foco visível padronizado (`:focus-visible`) e `focus trap` nos modais (Tab cíclico, Esc fecha,
  foco restaurado ao elemento de origem)
- `aria-label`, `aria-invalid`, `aria-describedby` nos campos; `role="switch"` no toggle
- Tabelas com `<caption>`/cabeçalhos e alternativa em cards no mobile
- Respeito a `prefers-reduced-motion`

---

## 📦 Build de produção

```bash
npm run build
npm run preview
```

Saída em `dist`, com separação automática de chunks:

| Chunk    | Conteúdo                                       |
| -------- | ----------------------------------------------- |
| `index`  | app + Vue + Pinia + Router (~136 kB / 48 kB gz) |
| `charts` | Chart.js + vue-chartjs                          |
| `db`     | dados de mock (faker) — só baixado no modo demo |
| por rota | cada página é um chunk carregado sob demanda    |

---

## 🗂️ Categorias iniciais

| Tipo (`CategoriaTipo`)        | Categorias                                                    |
| ------------------------------ | -------------------------------------------------------------- |
| Conta Fixa (`CONTA_FIXA`)     | Aluguel, Energia, Água, Internet, Plano de Saúde               |
| Conta Variável (`CONTA_VARIAVEL`) | Alimentação, Transporte, Lazer, Compras, Educação          |
| Renda (`RENDA`)               | Salário, Freelance, Reembolso                                  |
| Investimentos (`INVESTIMENTO`) | Poupança, Ações (saída/aporte), Rendimentos (entrada)         |

Cada categoria declara também o `movimento` (`ENTRADA` ou `SAIDA`), e os formulários só exibem as
categorias compatíveis com o tipo de lançamento em edição.

---

## 🔌 Backend

Repositório separado: [`simple-flow-backend`](https://github.com/VitorLopesV/simple-flow-backend)
(Node.js + TypeScript, Express, arquitetura limpa, Supabase para persistência e autenticação,
isolamento multi-tenant via Row Level Security).

O contrato esperado (rotas, payloads e respostas) está descrito no README desse repositório.

---

## 🚀 Deploy

Frontend publicado na Vercel (Root Directory na raiz do repositório, preset Vite). O backend tem deploy
próprio no repositório dele.

---

## Dados de demonstração (modo mock)

Com `VITE_USE_MOCK=true`:

- os dados são gerados por `@faker-js/faker` (locale `pt_BR`) com **seed fixa**, então cada
  recarga produz exatamente o mesmo cenário: 8 meses de entradas e saídas, 3 cartões com faturas
  e transações parceladas;
- as alterações (criar/editar/excluir/pagar fatura) valem apenas para a sessão — **não são
  persistidas**;
- o módulo de mock fica atrás de um `import()` dinâmico e cai em um chunk separado
  (`assets/db-*.js`), ou seja, o faker **não entra no bundle principal** e nem é baixado quando o
  mock está desligado.

Para conventions de código e detalhes voltados a agentes de IA, veja
[`CLAUDE.md`](../CLAUDE.md).
