let tail: Promise<unknown> = Promise.resolve();

/**
 * Runs write commands one at a time. The database has one connection and its transactions do not
 * nest, so two quick taps must not start two transactions at once.
 */
export function serial<T>(task: () => Promise<T>): Promise<T> {
  const result = tail.then(task, task);
  tail = result.catch(() => undefined);
  return result;
}

/**
 * Resolves when the writes queued so far are done. Reads that run when a screen gains focus wait
 * for it, so they see what the screen that was just left has saved. It first waits one turn,
 * because that save and this read can start in the same moment, in either order.
 */
export async function afterWrites(): Promise<void> {
  await Promise.resolve();
  await tail;
}
