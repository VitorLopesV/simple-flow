/**
 * Dados de demonstração do módulo Organização (áreas, tarefas, Super tasks, rotina e sprint),
 * para o modo mock mostrar as telas "cheias". As datas são relativas a hoje, então a semana
 * atual sempre tem tarefas passadas, de hoje e futuras. Não roda nos testes (`MODE === 'test'`),
 * que partem de uma conta vazia.
 */
import type { ID } from '@/types/common'
import type { RoutineItem } from '@/types/routine'
import type { Task } from '@/types/task'
import { addDays, mondayOf } from '@/utils/sprint'

type Db = typeof import('./db')

let seeded = false

export function seedOrganization(db: Db): void {
  if (seeded) return
  seeded = true

  const today = db.todayISO
  const monday = mondayOf(today)
  const nextMonday = addDays(monday, 7)
  const currentSprint = `spr_${monday}`
  const nextSprint = `spr_${nextMonday}`
  const stamp = (iso: string, hour = '12:00') => `${iso}T${hour}:00.000Z`

  // Áreas comuns (a Rotina, do sistema, já existe)
  const area = (name: string, color: string): ID => {
    const id = db.newId('are')
    db.areas.push({ id, name, color, system: false, createdAt: db.now() })
    return id
  }
  const work = area('Trabalho', '#3b82f6')
  const college = area('Faculdade', '#a855f7')
  const home = area('Casa', '#f59e0b')
  const health = area('Saúde', '#10b981')
  const family = area('Família', '#ec4899')
  area('Projetos pessoais', '#14b8a6')

  // Super tasks
  const superTask = (areaId: ID, title: string, endDate: string | null, notes: string | null): ID => {
    const id = db.newId('sup')
    db.superTasks.push({
      id,
      areaId,
      title,
      notes,
      endDate,
      completedAt: null,
      archived: false,
      archivedAt: null,
      createdAt: db.now(),
    })
    return id
  }
  const tcc = superTask(college, 'Entrega do TCC', addDays(today, 21), 'Capítulos, revisão da orientadora e apresentação.')
  const office = superTask(home, 'Reforma do escritório', addDays(today, 30), null)
  const trip = superTask(family, 'Viagem de fim de ano', null, 'Passagens, hospedagem e roteiro.')

  const task = (
    areaId: ID,
    title: string,
    overrides: Partial<Task> = {},
  ): Task => {
    const record: Task = {
      id: db.newId('tar'),
      areaId,
      title,
      day: null,
      time: null,
      estimateMinutes: null,
      difficulty: null,
      priority: null,
      notes: null,
      sprintId: null,
      done: false,
      completedAt: null,
      late: false,
      superTaskId: null,
      archived: false,
      archivedAt: null,
      createdAt: stamp(addDays(today, -10)),
      ...overrides,
    }
    db.tasks.push(record)
    return record
  }

  /** Tarefa já planejada no sprint atual, no dia `offset` (0 = segunda). */
  const planned = (areaId: ID, title: string, offset: number, overrides: Partial<Task> = {}) =>
    task(areaId, title, {
      sprintId: currentSprint,
      day: addDays(monday, offset),
      estimateMinutes: 60,
      difficulty: 'MEDIA',
      priority: 'MEDIA',
      ...overrides,
    })

  const completed = (offset: number, late = false): Partial<Task> => ({
    done: true,
    late,
    completedAt: stamp(addDays(monday, offset + (late ? 1 : 0)), '15:30'),
  })

  // Semana atual: passado (concluídas, atrasada), hoje e futuro
  planned(work, 'Preparar relatório mensal', 0, { time: '09:00', estimateMinutes: 120, difficulty: 'DIFICIL', priority: 'ALTA', ...completed(0) })
  planned(health, 'Consulta no dentista', 1, { time: '14:00', estimateMinutes: 60, difficulty: 'FACIL', ...completed(1) })
  planned(home, 'Pagar o condomínio', 1, { estimateMinutes: 15, difficulty: 'FACIL', priority: 'ALTA', ...completed(1, true) })
  planned(college, 'Ler artigo sobre arquitetura limpa', 2, { time: '20:00', estimateMinutes: 60, ...completed(2) })
  planned(work, 'Responder e-mails pendentes', 2, { estimateMinutes: 30, difficulty: 'FACIL' })
  planned(college, 'Escrever o capítulo 3 do TCC', 3, {
    time: '09:30',
    estimateMinutes: 240,
    difficulty: 'DIFICIL',
    priority: 'ALTA',
    superTaskId: tcc,
  })
  planned(work, 'Reunião de alinhamento do projeto', 3, { time: '15:00', estimateMinutes: 60, priority: 'ALTA', ...completed(3) })
  planned(home, 'Comprar tinta para o escritório', 3, { time: '18:30', estimateMinutes: 30, difficulty: 'FACIL', superTaskId: office })
  planned(work, 'Revisar o pull request da equipe', 4, { time: '10:00', estimateMinutes: 60 })
  planned(family, 'Pesquisar hospedagem da viagem', 4, { estimateMinutes: 120, difficulty: 'MEDIA', superTaskId: trip })
  planned(health, 'Marcar exames de rotina', 4, { estimateMinutes: 15, difficulty: 'FACIL', priority: 'BAIXA' })

  // Próximo sprint (planejamento)
  const upcoming = (areaId: ID, title: string, offset: number, overrides: Partial<Task> = {}) =>
    task(areaId, title, {
      sprintId: nextSprint,
      day: addDays(nextMonday, offset),
      estimateMinutes: 60,
      difficulty: 'MEDIA',
      priority: 'MEDIA',
      ...overrides,
    })
  upcoming(college, 'Revisão do TCC com a orientadora', 1, { time: '16:00', priority: 'ALTA', superTaskId: tcc })
  upcoming(work, 'Planejar o trimestre', 0, { estimateMinutes: 120, difficulty: 'DIFICIL' })
  upcoming(home, 'Contratar o marceneiro', 2, { estimateMinutes: 30, superTaskId: office })

  // Backlog: com e sem estimativa, devolvida de um sprint anterior, filhas das Super tasks, arquivada
  task(work, 'Estudar testes end-to-end', { estimateMinutes: 120, difficulty: 'MEDIA', priority: 'MEDIA' })
  task(work, 'Atualizar o currículo')
  task(college, 'Montar os slides da apresentação', {
    superTaskId: tcc,
    estimateMinutes: 120,
    difficulty: 'MEDIA',
    priority: 'ALTA',
  })
  task(college, 'Formatar a bibliografia (ABNT)', { superTaskId: tcc, estimateMinutes: 60, difficulty: 'FACIL' })
  task(home, 'Escolher a bancada e a cadeira', { superTaskId: office, estimateMinutes: 60 })
  task(home, 'Trocar a lâmpada da sala', { estimateMinutes: 15, difficulty: 'FACIL', priority: 'BAIXA' })
  task(family, 'Comprar as passagens', { superTaskId: trip, estimateMinutes: 60, difficulty: 'FACIL', priority: 'ALTA' })
  task(health, 'Renovar o plano de academia', {
    estimateMinutes: 15,
    difficulty: 'FACIL',
    priority: 'MEDIA',
    notCompletedInSprintOf: addDays(monday, -7),
  })
  task(family, 'Organizar o aniversário da mãe', {
    estimateMinutes: 120,
    difficulty: 'MEDIA',
    priority: 'ALTA',
    notCompletedInSprintOf: addDays(monday, -14),
  })
  task(home, 'Doar roupas antigas', { archived: true, archivedAt: stamp(addDays(today, -3)), createdAt: stamp(addDays(today, -40)) })
  task(work, 'Configurar o ambiente de homologação', {
    done: true,
    sprintId: `spr_${addDays(monday, -7)}`,
    day: addDays(monday, -5),
    estimateMinutes: 120,
    difficulty: 'DIFICIL',
    priority: 'ALTA',
    completedAt: stamp(addDays(monday, -5), '17:00'),
  })

  // Rotina
  const routine = (
    name: string,
    repeat: RoutineItem['repeat'],
    times: RoutineItem['times'],
  ): RoutineItem => {
    const item: RoutineItem = {
      id: db.newId('rot'),
      areaId: db.areas[0]!.id,
      name,
      repeat,
      times,
      createdAt: stamp(addDays(today, -30)),
    }
    db.routineItems.push(item)
    return item
  }
  routine('Treinar', { mode: 'DIAS_DA_SEMANA', days: [1, 3, 5] }, [{ time: '07:00' }])
  const reading = routine('Ler 20 minutos', { mode: 'DIAS_DA_SEMANA', days: [1, 2, 3, 4, 5] }, [{ time: null }])
  const medicine = routine('Tomar vitaminas', { mode: 'DIAS_DA_SEMANA', days: [1, 2, 3, 4, 5] }, [{ time: '08:00' }, { time: '20:00' }])
  routine('Revisar finanças da semana', { mode: 'A_CADA_N_DIAS', interval: 7, startDate: addDays(monday, 5) }, [{ time: '10:00' }])
  routine('Regar as plantas', { mode: 'A_CADA_N_DIAS', interval: 3, startDate: addDays(monday, -2) }, [{ time: null }])

  // Ocorrências já concluídas nos dias que passaram da semana atual
  for (let offset = 0; offset < 5; offset += 1) {
    const date = addDays(monday, offset)
    if (date >= today) break
    db.completedOccurrences.set(`ocr_${reading.id}_${date}_0`, stamp(date, '21:00'))
    db.completedOccurrences.set(`ocr_${medicine.id}_${date}_0`, stamp(date, '08:10'))
    if (offset % 2 === 0) db.completedOccurrences.set(`ocr_${medicine.id}_${date}_1`, stamp(date, '20:05'))
  }

  // Recompensas
  db.defaultReward.value = 'Jantar no restaurante favorito'
  db.sprintRewards.set(currentSprint, 'Assistir a um filme no cinema')
}
