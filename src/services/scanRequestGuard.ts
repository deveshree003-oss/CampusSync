/** Protect the current editor from progress, success, or failure of obsolete scans. */
export function createScanRequestGuard() {
  let generation = 0;
  return {
    start: () => ++generation,
    invalidate: () => { generation += 1; },
    isCurrent: (requestId: number) => requestId === generation,
  };
}
