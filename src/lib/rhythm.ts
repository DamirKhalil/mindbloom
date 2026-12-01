// "Ритм дня": counts taken directly from the user's local items, nothing estimated.
export function dayRhythm<E extends { date: string; start?: string }>(
  events: E[],
  tasks: { done: boolean }[],
  day: string,
) {
  const todays = events
    .filter((e) => e.date === day)
    .sort((a, b) => (a.start ?? "99").localeCompare(b.start ?? "99"));
  return {
    eventsCount: todays.length,
    events: todays,
    tasksDone: tasks.filter((t) => t.done).length,
    tasksTotal: tasks.length,
  };
}

export function hourAngle(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (((h ?? 0) + (m ?? 0) / 60) / 24) * 360;
}
