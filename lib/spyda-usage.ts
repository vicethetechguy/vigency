import { redisPipeline } from './redis';
import { spydaCodeStates, type SpydaCodeState } from './spyda';

/**
 * Whether Spyda codes sold on Vigency have been redeemed in Spyda.
 * A used code never becomes unused again, so once Spyda says "used" it is
 * remembered here (spyda:used:<code>) and Spyda isn't asked about it again.
 */
const usedKey = (code: string) => `spyda:used:${code}`;

export async function spydaUsage(codes: string[]): Promise<Record<string, SpydaCodeState>> {
  const unique = [...new Set(codes.filter(Boolean))];
  if (!unique.length) return {};
  const out: Record<string, SpydaCodeState> = {};
  const known = await redisPipeline(unique.map((c) => ['GET', usedKey(c)])).catch(() => unique.map(() => null));
  const ask: string[] = [];
  unique.forEach((c, i) => {
    const v = known[i];
    if (typeof v === 'string') out[c] = { state: 'used', usedAt: v || undefined };
    else ask.push(c);
  });
  if (ask.length) {
    const fresh = await spydaCodeStates(ask);
    const remember: (string | number)[][] = [];
    for (const c of ask) {
      out[c] = fresh[c] ?? { state: 'unknown' };
      if (out[c].state === 'used') remember.push(['SET', usedKey(c), out[c].usedAt ?? '']);
    }
    if (remember.length) await redisPipeline(remember).catch(() => {});
  }
  return out;
}
