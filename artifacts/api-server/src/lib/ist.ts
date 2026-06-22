const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export function getISTNow(): Date {
  return new Date(Date.now() + IST_OFFSET_MS);
}

export function getISTDateString(): string {
  return getISTNow().toISOString().slice(0, 10);
}
