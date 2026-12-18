import type { Task, TaskStatus } from '../types';
import { addRow, getCol, logActivity, nextId, subscribeCol, updateRow } from '../data/store';

export function subscribeTasks(cb: (t: Task[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('tasks', cb);
}

export function subscribeActivity(cb: (a: import('../types').ActivityEntry[]) => void, _onError?: (e: unknown) => void) {
  return subscribeCol('activity', cb);
}

export interface NewTask {
  patientId?: string;
  patientName?: string;
  phone?: string;
  reason: string;
  note?: string;
  assignedTo: string;
  callbackNeeded: boolean;
  dueDate?: string;
}

/** Zabilježi poziv/zahtjev kao zadatak i dodijeli odgovornu osobu. */
export async function addTask(data: NewTask, userName: string) {
  const task: Task = {
    id: nextId(),
    ...data,
    createdBy: userName,
    createdAt: new Date(),
    status: 'nov',
  };
  addRow('tasks', task);
  logActivity({
    user: userName, type: 'zadatak', action: 'Zadatak kreiran',
    detail: `${data.reason}${data.patientName ? ` — ${data.patientName}` : ''} (dodijeljeno: ${data.assignedTo})`,
  });
  return task;
}

/** Promjena statusa zadatka: nov → u obradi → završen. */
export async function setTaskStatus(task: Task, status: TaskStatus, userName: string, resultNote?: string) {
  const patch: Partial<Task> = { status };
  if (status === 'zavrsen') {
    patch.completedAt = new Date();
    if (resultNote) patch.resultNote = resultNote;
  }
  updateRow('tasks', task.id, patch);
  const labels: Record<TaskStatus, string> = { nov: 'Nov', u_obradi: 'U obradi', zavrsen: 'Završen' };
  logActivity({
    user: userName, type: 'zadatak', action: `Zadatak: ${labels[status]}`,
    detail: `${task.reason}${task.patientName ? ` — ${task.patientName}` : ''}`,
  });
}

export async function updateTask(id: string, patch: Partial<Task>, userName: string, taskForLog?: Task) {
  updateRow('tasks', id, patch);
  if (taskForLog) {
    logActivity({
      user: userName, type: 'zadatak', action: 'Zadatak izmijenjen',
      detail: taskForLog.reason,
    });
  }
}

export function allTasks(): Task[] {
  return getCol('tasks');
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  nov: 'Nov',
  u_obradi: 'U obradi',
  zavrsen: 'Završen',
};
