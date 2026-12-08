import type { AlertsDto } from '@/types/dto'
import type { AppNotification, NotificationKind } from '@/types/notification'
import { isExpenseOverdue } from '@/types/expense'
import { formatCurrency } from '@/utils/currencyFormatter'
import { formatDate, toISODate } from '@/utils/dateFormatter'
import { addDays, mondayOf } from '@/utils/sprint'
import { wouldBeLate } from '@/utils/taskCompletion'
import { http, USE_MOCK } from './http'
import { toNotifications } from './mappers'
import { delay, mockDb } from './mock'
import { sprintService } from './sprintService'

/** Mesma ordem do backend no mesmo dia: resultado, rotina, contas vencidas, contas a vencer, tarefas. */
const KIND_ORDER: Record<NotificationKind, number> = {
  RESULTADO_SPRINT: 0,
  ROTINA_INCOMPLETA: 1,
  CONTA_VENCIDA: 2,
  CONTA_A_VENCER: 3,
  TAREFA_ATRASADA: 4,
}
/** "A vencer": saída pendente que vence de hoje até hoje + 3 dias; vencida só alerta nos últimos 60 dias (como o backend). */
const DUE_SOON_DAYS = 3
const OVERDUE_LOOKBACK_DAYS = 60

function dueWhen(dueDate: string, today: string): string {
  if (dueDate === today) return 'vence hoje'
  if (dueDate === addDays(today, 1)) return 'vence amanhã'
  return `vence em ${shortDate(dueDate)}`
}
/** A rotina incompleta só alerta a partir das 20:00. */
const ROUTINE_ALERT_HOUR = 20

function shortDate(iso: string): string {
  return formatDate(iso).slice(0, 5)
}

export const notificationService = {
  /**
   * Alertas do módulo Organização, calculados na hora (nada é gravado), como `GET /alertas` (#75):
   * tarefa atrasada do sprint aberto, rotina do dia incompleta depois das 20h e o resultado do sprint
   * recém-fechado (fim de semana), mais as contas a vencer (até 3 dias) e vencidas (saídas pendentes e faturas de
   * cartão em aberto), que valem em qualquer dia. Ordem: data decrescente, tipo e id.
   */
  async list(): Promise<AppNotification[]> {
    if (USE_MOCK) {
      const now = new Date()
      const today = toISODate(now)
      const [view, board] = await Promise.all([sprintService.get('current'), sprintService.getScoreboard('current')])
      const alerts: (AppNotification & { kind: NotificationKind })[] = []

      if (view.sprint.status === 'FECHADO') {
        const { percentage, bonus } = board.scoreboard
        const sprintOf = shortDate(board.startDate)
        const percent = `${percentage.toLocaleString('pt-BR')}%`
        alerts.push({
          id: `resultado-sprint:${board.sprintId}`,
          kind: 'RESULTADO_SPRINT',
          title: bonus ? 'Bônus do sprint liberado' : 'Bônus do sprint não liberado',
          description: bonus
            ? `Você fechou o sprint de ${sprintOf} com ${percent}.${board.reward ? ` Recompensa: ${board.reward}.` : ''}`
            : `O sprint de ${sprintOf} fechou com ${percent} (meta: 90%).`,
          date: addDays(mondayOf(today), 4),
        })
      } else {
        const tasks = await sprintService.listTasks(view.sprint.id)
        for (const task of tasks) {
          if (task.done || !task.day || !wouldBeLate(task, now)) continue
          const at = task.time ? ` às ${task.time.slice(0, 5)}` : ''
          alerts.push({
            id: `tarefa-atrasada:${task.id}:${task.day}`,
            kind: 'TAREFA_ATRASADA',
            title: 'Tarefa atrasada',
            description: `"${task.title}" venceu em ${shortDate(task.day)}${at}. Concluir agora vale só 20% dos pontos.`,
            date: task.day,
          })
        }

        const todays = view.occurrences.filter((entry) => entry.date === today)
        const done = todays.filter((entry) => entry.completedAt).length
        if (now.getHours() >= ROUTINE_ALERT_HOUR && todays.length > done) {
          alerts.push({
            id: `rotina-incompleta:${today}`,
            kind: 'ROTINA_INCOMPLETA',
            title: 'Rotina de hoje incompleta',
            description: `Você concluiu ${done} de ${todays.length} itens da rotina. Cumpra a missão do dia para pontuar.`,
            date: today,
          })
        }
      }

      const db = await mockDb()
      for (const expense of db.expensesWithInvoices()) {
        const due = expense.dueDate
        if (expense.status !== 'PENDENTE' || !due) continue
        if (due < addDays(today, -OVERDUE_LOOKBACK_DAYS) || due > addDays(today, DUE_SOON_DAYS)) continue
        // O Intl usa espaço sem quebra após "R$"; o backend normaliza para espaço comum.
        const label = `"${expense.description}" (${formatCurrency(expense.amount).replace(/ /g, ' ')})`
        const overdue = isExpenseOverdue(expense, today)
        alerts.push({
          id: overdue ? `conta-vencida:${expense.id}` : `conta-a-vencer:${expense.id}:${due}`,
          kind: overdue ? 'CONTA_VENCIDA' : 'CONTA_A_VENCER',
          title: overdue ? 'Conta vencida' : 'Conta a vencer',
          description: overdue ? `${label} venceu em ${shortDate(due)}.` : `${label} ${dueWhen(due, today)}.`,
          date: due,
        })
      }

      alerts.sort(
        (a, b) => b.date.localeCompare(a.date) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.id.localeCompare(b.id),
      )
      return delay(alerts)
    }

    const { data } = await http.get<AlertsDto>('/alertas')
    return toNotifications(data)
  },
}
