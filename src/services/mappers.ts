/**
 * Conversão entre o JSON da API (campos em português, ver `types/dto.ts`) e os
 * tipos de domínio em inglês usados pelo resto do frontend.
 *
 * Só os services chamam estas funções, e só na borda HTTP: o modo mock já guarda
 * os dados no formato de domínio. Quando o backend migrar o contrato, só este
 * arquivo e `types/dto.ts` mudam.
 */
import type { Area, AreaPayload } from '@/types/area'
import type { HomeBill, HomeOccurrence, HomeSummary, HomeTask } from '@/types/home'
import type { AppNotification } from '@/types/notification'
import type { User, UserSession, LoginPayload, ProfilePayload, RegisterPayload } from '@/types/auth'
import type { Category } from '@/types/category'
import type { RoutineItem, RoutinePayload } from '@/types/routine'
import type {
  RoutineOccurrence,
  Sprint,
  SprintHistoryEntry,
  SprintReward,
  SprintScoreboard,
  SprintView,
} from '@/types/sprint'
import type { SuperTask, SuperTaskEdit, SuperTaskPayload } from '@/types/superTask'
import type { Task, TaskEdit, TaskPayload } from '@/types/task'
import type { Paginated, SeriesPoint } from '@/types/common'
import type {
  CardTransaction,
  CardTransactionBatchEdit,
  CardTransactionPayload,
  CreditCard,
  CreditCardPayload,
  CreditCardWithInvoice,
  DetailedInvoice,
} from '@/types/creditCard'
import type { CategoryTotal, DashboardSummary, RecentTransaction } from '@/types/dashboard'
import type {
  AlertDto,
  AlertsDto,
  HomeBillDto,
  HomeOccurrenceDto,
  HomeSummaryDto,
  HomeTaskDto,
  AreaDto,
  AreaPayloadDto,
  CardTransactionBatchEditDto,
  CardTransactionBatchRemoveDto,
  CardTransactionDto,
  CardTransactionPayloadDto,
  CategoryDto,
  CategoryTotalDto,
  CreditCardDto,
  CreditCardPayloadDto,
  CreditCardWithInvoiceDto,
  RoutineItemDto,
  RoutineOccurrenceDto,
  RoutinePayloadDto,
  SprintDto,
  SprintHistoryEntryDto,
  SprintHistoryPageDto,
  SprintRewardDto,
  SprintScoreboardDto,
  SprintViewDto,
  SuperTaskDto,
  SuperTaskEditDto,
  SuperTaskPayloadDto,
  TaskDto,
  TaskEditDto,
  TaskPayloadDto,
  DashboardSummaryDto,
  DetailedInvoiceDto,
  ExpenseDto,
  ExpensePayloadDto,
  ExpenseSummaryDto,
  IncomeDto,
  IncomePayloadDto,
  IncomeSummaryDto,
  LoginDto,
  NavigationLimitsDto,
  ProfileDto,
  RecentTransactionDto,
  RegisterDto,
  SeriesPointDto,
  UserDto,
  UserSessionDto,
} from '@/types/dto'
import type { Expense, ExpensePayload, ExpenseSummary } from '@/types/expense'
import type { Income, IncomePayload, IncomeSummary } from '@/types/income'
import type { NavigationLimits } from '@/types/period'
import { fromReferenceMonth } from '@/utils/dateFormatter'

export function mapPage<TDto, T>(page: Paginated<TDto>, map: (dto: TDto) => T): Paginated<T> {
  return { ...page, items: page.items.map(map) }
}

function toSeriesPoint(dto: SeriesPointDto): SeriesPoint {
  return { label: dto.label, value: dto.valor }
}

function toCategoryTotal(dto: CategoryTotalDto): CategoryTotal {
  return { name: dto.nome, color: dto.cor, total: dto.total }
}

// ---------------------------------------------------------------------- auth

export function toUser(dto: UserDto): User {
  return {
    id: dto.id,
    email: dto.email,
    name: dto.nome,
    phone: dto.telefone,
    photoUrl: dto.fotoUrl,
  }
}

export function toUserSession(dto: UserSessionDto): UserSession {
  return {
    user: toUser(dto.usuario),
    accessToken: dto.accessToken,
    refreshToken: dto.refreshToken,
    expiresIn: dto.expiresIn,
  }
}

export function toLoginDto(payload: LoginPayload): LoginDto {
  return { email: payload.email, senha: payload.password }
}

export function toRegisterDto(payload: RegisterPayload): RegisterDto {
  return { email: payload.email, senha: payload.password, nome: payload.name }
}

export function toProfileDto(payload: ProfilePayload): ProfileDto {
  return {
    nome: payload.name,
    email: payload.email,
    telefone: payload.phone,
    fotoUrl: payload.photoUrl,
  }
}

// ---------------------------------------------------------------- categorias

export function toCategory(dto: CategoryDto): Category {
  return { id: dto.id, name: dto.nome, type: dto.tipo, movement: dto.movimento, color: dto.cor }
}

// ------------------------------------------------------------------ entradas

export function toIncome(dto: IncomeDto): Income {
  return {
    id: dto.id,
    description: dto.descricao,
    amount: dto.valor,
    date: dto.data,
    categoryId: dto.categoriaId,
    type: dto.tipo,
    recurring: dto.recorrente,
    notes: dto.observacao,
    seriesId: dto.serieId,
    manuallyEdited: dto.editadoManualmente,
    createdAt: dto.criadoEm,
    updatedAt: dto.atualizadoEm,
  }
}

export function toIncomePayloadDto(payload: IncomePayload): IncomePayloadDto {
  return {
    descricao: payload.description,
    valor: payload.amount,
    data: payload.date,
    categoriaId: payload.categoryId,
    tipo: payload.type,
    recorrente: payload.recurring,
    observacao: payload.notes,
  }
}

export function toIncomeSummary(dto: IncomeSummaryDto): IncomeSummary {
  return {
    total: dto.total,
    count: dto.quantidade,
    average: dto.media,
    previousMonthTotal: dto.totalMesAnterior,
    byCategory: dto.porCategoria.map((item) => ({
      categoryId: item.categoriaId,
      ...toCategoryTotal(item),
    })),
  }
}

// -------------------------------------------------------------------- saídas

export function toExpense(dto: ExpenseDto): Expense {
  return {
    id: dto.id,
    description: dto.descricao,
    amount: dto.valor,
    date: dto.data,
    categoryId: dto.categoriaId,
    type: dto.tipo,
    status: dto.status,
    dueDate: dto.vencimento,
    paidAt: dto.pagoEm,
    paymentMethod: dto.formaPagamento,
    cardId: dto.cartaoId,
    recurring: dto.recorrente,
    notes: dto.observacao,
    createdAt: dto.criadoEm,
    updatedAt: dto.atualizadoEm,
    automatic: dto.automatica,
    seriesId: dto.serieId,
    manuallyEdited: dto.editadoManualmente,
  }
}

export function toExpensePayloadDto(payload: ExpensePayload): ExpensePayloadDto {
  return {
    descricao: payload.description,
    valor: payload.amount,
    data: payload.date,
    categoriaId: payload.categoryId,
    tipo: payload.type,
    status: payload.status,
    vencimento: payload.dueDate,
    pagoEm: payload.paidAt,
    formaPagamento: payload.paymentMethod,
    cartaoId: payload.cardId,
    recorrente: payload.recurring,
    observacao: payload.notes,
    automatica: payload.automatic,
  }
}

export function toExpenseSummary(dto: ExpenseSummaryDto): ExpenseSummary {
  return {
    total: dto.total,
    count: dto.quantidade,
    average: dto.media,
    paidTotal: dto.totalPago,
    pendingTotal: dto.totalPendente,
    previousMonthTotal: dto.totalMesAnterior,
    byCategory: dto.porCategoria.map((item) => ({
      categoryId: item.categoriaId,
      ...toCategoryTotal(item),
    })),
    // `?? []` cobre um backend que ainda não devolva `porTipo`.
    byType: (dto.porTipo ?? []).map((item) => ({ type: item.tipo, total: item.total })),
  }
}

// ------------------------------------------------------------------- cartões

export function toCreditCard(dto: CreditCardDto): CreditCard {
  return {
    id: dto.id,
    name: dto.nome,
    brand: dto.bandeira,
    lastDigits: dto.ultimosDigitos,
    limit: dto.limite,
    closingDay: dto.diaFechamento,
    dueDay: dto.diaVencimento,
    color: dto.cor,
    active: dto.ativo,
    createdAt: dto.criadoEm,
  }
}

export function toCreditCardPayloadDto(payload: CreditCardPayload): CreditCardPayloadDto {
  return {
    nome: payload.name,
    bandeira: payload.brand,
    ultimosDigitos: payload.lastDigits,
    limite: payload.limit,
    diaFechamento: payload.closingDay,
    diaVencimento: payload.dueDay,
    cor: payload.color,
    ativo: payload.active,
  }
}

export function toCardTransaction(dto: CardTransactionDto): CardTransaction {
  return {
    id: dto.id,
    cardId: dto.cartaoId,
    invoiceId: dto.faturaId,
    description: dto.descricao,
    amount: dto.valor,
    date: dto.data,
    categoryId: dto.categoriaId,
    type: dto.tipo,
    installment: dto.parcelaAtual,
    totalInstallments: dto.totalParcelas,
    recurring: dto.recorrente,
    notes: dto.observacao,
    seriesId: dto.serieId,
    manuallyEdited: dto.editadoManualmente,
    createdAt: dto.criadoEm,
    updatedAt: dto.atualizadoEm,
  }
}

export function toCardTransactionPayloadDto(
  payload: CardTransactionPayload,
): CardTransactionPayloadDto {
  return {
    descricao: payload.description,
    valor: payload.amount,
    data: payload.date,
    categoriaId: payload.categoryId,
    tipo: payload.type,
    parcelaAtual: payload.installment,
    totalParcelas: payload.totalInstallments,
    recorrente: payload.recurring,
    observacao: payload.notes,
  }
}

export function toCardTransactionBatchEditDto(
  edit: CardTransactionBatchEdit,
): CardTransactionBatchEditDto {
  return {
    ids: edit.ids,
    ...(edit.categoryId !== undefined && { categoriaId: edit.categoryId }),
    ...(edit.type !== undefined && { tipo: edit.type }),
  }
}

export function toCardTransactionBatchRemoveDto(ids: string[]): CardTransactionBatchRemoveDto {
  return { ids }
}

export function toDetailedInvoice(dto: DetailedInvoiceDto): DetailedInvoice {
  return {
    id: dto.id,
    cardId: dto.cartaoId,
    referenceMonth: dto.competencia,
    closingDate: dto.fechamento,
    dueDate: dto.vencimento,
    total: dto.total,
    status: dto.status,
    paidAt: dto.pagoEm,
    transactions: dto.transacoes.map(toCardTransaction),
  }
}

export function toCreditCardWithInvoice(dto: CreditCardWithInvoiceDto): CreditCardWithInvoice {
  return {
    card: toCreditCard(dto.cartao),
    invoice: dto.fatura ? toDetailedInvoice(dto.fatura) : null,
    limitUsage: dto.usoLimite,
  }
}

// -------------------------------------------------------------- competências

export function toNavigationLimits(dto: NavigationLimitsDto): NavigationLimits {
  return {
    firstMonth: fromReferenceMonth(dto.primeiroMes),
    lastMonth: fromReferenceMonth(dto.ultimoMes),
  }
}

// ----------------------------------------------------------------- dashboard

function toRecentTransaction(dto: RecentTransactionDto): RecentTransaction {
  return {
    id: dto.id,
    movement: dto.tipo,
    action: dto.acao ?? 'ADICIONADO',
    occurredAt: dto.ocorridoEm,
    description: dto.descricao,
    amount: dto.valor,
    date: dto.data,
    categoryName: dto.categoriaNome,
    categoryColor: dto.categoriaCor,
  }
}

export function toDashboardSummary(dto: DashboardSummaryDto): DashboardSummary {
  return {
    totalIncome: dto.totalEntradas,
    totalExpenses: dto.totalSaidas,
    balance: dto.saldo,
    totalInvoices: dto.totalFaturas,
    incomeChange: dto.variacaoEntradas,
    expenseChange: dto.variacaoSaidas,
    incomeSeries: dto.serieEntradas.map(toSeriesPoint),
    expenseSeries: dto.serieSaidas.map(toSeriesPoint),
    // Os campos opcionais seguem ausentes quando o backend não os devolve: a
    // Dashboard trata a ausência como "sem cartão".
    invoiceSeries: dto.serieFaturas?.map(toSeriesPoint),
    expensesByCategory: dto.gastosPorCategoria.map(toCategoryTotal),
    // `?? []` cobre um backend que ainda não devolva `entradasPorCategoria`.
    incomeByCategory: (dto.entradasPorCategoria ?? []).map(toCategoryTotal),
    cardExpensesByType: dto.gastosCartoesPorTipo?.map((item) => ({
      type: item.tipo,
      total: item.total,
    })),
    cardExpensesByCategory: dto.gastosCartoesPorCategoria?.map(toCategoryTotal),
    recentTransactions: dto.transacoesRecentes.map(toRecentTransaction),
  }
}

// -------------------------------------------------------------------- áreas

export function toArea(dto: AreaDto): Area {
  return { id: dto.id, name: dto.nome, color: dto.cor, system: dto.sistema, createdAt: dto.criadoEm }
}

export function toAreaPayloadDto(payload: AreaPayload): AreaPayloadDto {
  return { nome: payload.name, cor: payload.color }
}

// ----------------------------------------------------------------- tarefas

export function toTask(dto: TaskDto): Task {
  return {
    id: dto.id,
    areaId: dto.areaId,
    title: dto.titulo,
    day: dto.dia,
    time: dto.hora,
    estimateMinutes: dto.tempoEstimado,
    difficulty: dto.dificuldade,
    priority: dto.prioridade,
    notes: dto.notas,
    sprintId: dto.sprintId ?? null,
    done: dto.concluida,
    completedAt: dto.concluidaEm,
    late: dto.atrasada,
    superTaskId: dto.superTaskId ?? null,
    archived: dto.arquivada,
    archivedAt: dto.arquivadaEm,
    createdAt: dto.criadoEm,
    notCompletedInSprintOf: dto.naoConcluidaNoSprintDe ?? null,
  }
}

export function toTaskEditDto(edit: TaskEdit): TaskEditDto {
  return {
    titulo: edit.title,
    dia: edit.day,
    hora: edit.time,
    tempoEstimado: edit.estimateMinutes,
    dificuldade: edit.difficulty,
    prioridade: edit.priority,
    notas: edit.notes,
  }
}

export function toTaskPayloadDto(payload: TaskPayload): TaskPayloadDto {
  return { ...toTaskEditDto(payload), areaId: payload.areaId }
}

// -------------------------------------------------------------- super task

export function toSuperTask(dto: SuperTaskDto): SuperTask {
  return {
    id: dto.id,
    areaId: dto.areaId,
    title: dto.titulo,
    notes: dto.notas,
    endDate: dto.dataTermino,
    completedAt: dto.concluidaEm,
    done: dto.concluida,
    archived: dto.arquivada,
    archivedAt: dto.arquivadaEm,
    createdAt: dto.criadoEm,
    tasks: dto.filhas.map(toTask),
    totalTasks: dto.totalFilhas,
    completedTasks: dto.filhasConcluidas,
    progress: dto.progresso,
    state: dto.estado,
    overdue: dto.vencida,
    canComplete: dto.podeConcluir,
  }
}

export function toSuperTaskEditDto(edit: SuperTaskEdit): SuperTaskEditDto {
  return { titulo: edit.title, notas: edit.notes, dataTermino: edit.endDate }
}

export function toSuperTaskPayloadDto(payload: SuperTaskPayload): SuperTaskPayloadDto {
  return { ...toSuperTaskEditDto(payload), areaId: payload.areaId }
}

// ------------------------------------------------------------------ rotina

export function toRoutineItem(dto: RoutineItemDto): RoutineItem {
  const { repeticao } = dto
  return {
    id: dto.id,
    areaId: dto.areaId,
    name: dto.nome,
    repeat:
      repeticao.modo === 'DIAS_DA_SEMANA'
        ? { mode: 'DIAS_DA_SEMANA', days: repeticao.dias }
        : { mode: 'A_CADA_N_DIAS', interval: repeticao.intervalo, startDate: repeticao.dataInicial },
    times: dto.vezes.map((slot) => ({ time: slot.hora ?? null })),
    createdAt: dto.criadoEm,
  }
}

export function toRoutinePayloadDto(payload: RoutinePayload): RoutinePayloadDto {
  const { repeat } = payload
  return {
    nome: payload.name,
    repeticao:
      repeat.mode === 'DIAS_DA_SEMANA'
        ? { modo: 'DIAS_DA_SEMANA', dias: repeat.days }
        : { modo: 'A_CADA_N_DIAS', intervalo: repeat.interval, dataInicial: repeat.startDate },
    vezes: payload.times.map((slot) => ({ hora: slot.time })),
  }
}

// ------------------------------------------------------------------ sprint

export function toSprint(dto: SprintDto): Sprint {
  return {
    id: dto.id,
    startDate: dto.inicio,
    endDate: dto.fim,
    status: dto.situacao,
    startedRoutineAt: dto.rotinaGeradaEm,
    createdAt: dto.criadoEm,
    reward: dto.recompensa ?? null,
  }
}

export function toRoutineOccurrence(dto: RoutineOccurrenceDto): RoutineOccurrence {
  return {
    id: dto.id,
    itemId: dto.itemId,
    name: dto.nome,
    date: dto.data,
    time: dto.hora,
    index: dto.indice,
    order: dto.ordem,
    completedAt: dto.concluidaEm,
  }
}

export function toSprintView(dto: SprintViewDto): SprintView {
  return {
    sprint: toSprint(dto.sprint),
    started: dto.iniciado,
    preview: dto.previa,
    occurrences: dto.ocorrencias.map(toRoutineOccurrence),
    reminders: dto.lembretes.map(toRoutineOccurrence),
    defaultReward: dto.recompensaPadrao ?? null,
    effectiveReward: dto.recompensaEfetiva ?? null,
  }
}

export function toSprintScoreboard(dto: SprintScoreboardDto): SprintScoreboard {
  const { placar } = dto
  return {
    sprintId: dto.sprintId,
    startDate: dto.inicio,
    endDate: dto.fim,
    started: dto.iniciado,
    preview: dto.previa,
    closed: dto.fechado ?? false,
    reward: dto.recompensa ?? null,
    scoreboard: {
      total: placar.total,
      done: placar.feitos,
      percentage: placar.percentual,
      bonus: placar.bonus,
      routine: {
        daysWithRoutine: placar.rotina.diasComRotina,
        daysCompleted: placar.rotina.diasCumpridos,
        pointsPerDay: placar.rotina.pontosPorDia,
        total: placar.rotina.total,
        done: placar.rotina.feitos,
      },
      tasks: {
        count: placar.tarefas.quantidade,
        completed: placar.tarefas.concluidas,
        total: placar.tarefas.total,
        done: placar.tarefas.feitos,
      },
    },
  }
}

/** Resposta de `PUT /sprints/{atual|proximo}/recompensa`. */
export function toSprintReward(dto: SprintRewardDto): SprintReward {
  return {
    sprintId: dto.sprintId,
    startDate: dto.inicio,
    endDate: dto.fim,
    reward: dto.recompensa,
    defaultReward: dto.recompensaPadrao,
    effectiveReward: dto.recompensaEfetiva,
  }
}

// -------------------------------------------------------------- sprint history

export function toSprintHistoryEntry(dto: SprintHistoryEntryDto): SprintHistoryEntry {
  const { rotina, tarefas } = dto
  return {
    sprintId: dto.sprintId,
    startDate: dto.inicio,
    endDate: dto.fim,
    closedAt: dto.fechadoEm,
    total: dto.total,
    done: dto.feitos,
    percentage: dto.percentual,
    bonus: dto.bonus,
    reward: dto.recompensa ?? null,
    rewardEarned: dto.recompensaConquistada,
    routine: {
      daysWithRoutine: rotina.diasComRotina,
      daysCompleted: rotina.diasCumpridos,
      pointsPerDay: rotina.pontosPorDia,
      total: rotina.total,
      done: rotina.feitos,
      days: rotina.dias.map((day) => ({
        date: day.data,
        completed: day.cumprido,
        items: day.itens.map((item) => ({ name: item.nome, time: item.hora, completed: item.concluida })),
      })),
    },
    tasks: {
      count: tarefas.quantidade,
      completed: tarefas.concluidas,
      total: tarefas.total,
      done: tarefas.feitos,
      late: tarefas.atrasadas,
      notCompleted: tarefas.naoConcluidas,
      items: tarefas.itens.map((item) => ({
        id: item.id,
        title: item.titulo,
        day: item.dia,
        time: item.hora,
        estimateMinutes: item.tempoEstimado,
        difficulty: item.dificuldade,
        priority: item.prioridade,
        points: item.pontos,
        earnedPoints: item.pontosGanhos,
        outcome: item.situacao,
      })),
    },
  }
}

export function toSprintHistoryPage(dto: SprintHistoryPageDto): Paginated<SprintHistoryEntry> {
  return mapPage(dto, toSprintHistoryEntry)
}

// -------------------------------------------------------------------- home

function toHomeOccurrence(dto: HomeOccurrenceDto): HomeOccurrence {
  return {
    id: dto.id,
    name: dto.nome,
    date: dto.data,
    time: dto.hora,
    done: dto.concluida,
    completedAt: dto.concluidaEm,
  }
}

function toHomeTask(dto: HomeTaskDto): HomeTask {
  return {
    id: dto.id,
    title: dto.titulo,
    areaId: dto.areaId,
    day: dto.dia,
    time: dto.hora,
    estimateMinutes: dto.tempoEstimado,
    difficulty: dto.dificuldade,
    priority: dto.prioridade,
    inSprint: dto.noSprint,
    done: dto.concluida,
    completedAt: dto.concluidaEm,
    overdue: dto.atrasada,
  }
}

function toHomeBill(dto: HomeBillDto): HomeBill {
  return {
    id: dto.id,
    description: dto.descricao,
    amount: dto.valor,
    dueDate: dto.vencimento,
    overdue: dto.vencida,
    automatic: dto.automatica,
    categoryId: dto.categoriaId,
    paymentMethod: dto.formaPagamento,
  }
}

export function toHomeSummary(dto: HomeSummaryDto): HomeSummary {
  const { placar, financas } = dto
  return {
    today: dto.hoje,
    weekend: dto.fimDeSemana,
    week: { start: dto.semana.inicio, end: dto.semana.fim },
    mission: {
      total: dto.missaoDoDia.total,
      completed: dto.missaoDoDia.concluidas,
      occurrences: dto.missaoDoDia.ocorrencias.map(toHomeOccurrence),
    },
    todayTasks: dto.tarefasDeHoje.map(toHomeTask),
    scoreboard: {
      sprintId: placar.sprintId,
      startDate: placar.inicio,
      endDate: placar.fim,
      closed: placar.fechado,
      closedAt: placar.fechadoEm,
      total: placar.total,
      done: placar.feitos,
      percentage: placar.percentual,
      bonus: placar.bonus,
      reward: placar.recompensa,
    },
    weekBills: {
      total: dto.contasDaSemana.total,
      count: dto.contasDaSemana.quantidade,
      bills: dto.contasDaSemana.contas.map(toHomeBill),
    },
    finances: {
      referenceMonth: financas.competencia,
      totalIncome: financas.totalEntradas,
      totalExpenses: financas.totalSaidas,
      balance: financas.saldo,
      totalInvoices: financas.totalFaturas,
      incomeChange: financas.variacaoEntradas,
      expenseChange: financas.variacaoSaidas,
      incomeSeries: financas.serieEntradas.map(toSeriesPoint),
      expenseSeries: financas.serieSaidas.map(toSeriesPoint),
    },
    reminders: dto.lembretes.map(toHomeOccurrence),
  }
}

// ----------------------------------------------------------------- alertas

export function toNotification(dto: AlertDto): AppNotification {
  return { id: dto.id, kind: dto.tipo, title: dto.titulo, description: dto.descricao, date: dto.data }
}

/** Resposta de `GET /alertas`: a lista já vem ordenada pelo backend (mais recente primeiro). */
export function toNotifications(dto: AlertsDto): AppNotification[] {
  return dto.alertas.map(toNotification)
}
