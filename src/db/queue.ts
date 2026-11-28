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
