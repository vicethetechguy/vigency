import crypto from 'node:crypto';

export type PaymentRecord = {
  reference: string;
  fullName: string;
  email: string;
  whatsapp: string;
  tier: string;
  credits: number;
  amountNGN: number;
  couponCode: string;
  referralCode?: string;
  referredBy?: string;
  timestamp: number;
}

/** Thrown when the Upstash database can't be used. `reason` is safe to log; it never includes the token. */
export class StorageError extends Error {
  constructor(public reason: 'missing_settings' | 'unauthorized' | 'unreachable' | 'command_failed', detail: string) {
    super(`Redis ${reason}: ${detail}`);
    this.name = 'StorageError';
  }
}

function redisSettings(): { url: string; token: string } {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    throw new StorageError('missing_settings', `UPSTASH_REDIS_REST_URL ${url ? 'set' : 'missing'}, UPSTASH_REDIS_REST_TOKEN ${token ? 'set' : 'missing'}`);
  }
  return { url: url.replace(/\/$/, ''), token };
}

async function upstash(path: string, body: unknown): Promise<any> {
  const { url, token } = redisSettings();
  let response: Response;
  try {
    response = await fetch(`${url}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch (error) {
    throw new StorageError('unreachable', error instanceof Error ? error.message : String(error));
  }
  if (response.status === 401 || response.status === 403) {
    throw new StorageError('unauthorized', `HTTP ${response.status}: check UPSTASH_REDIS_REST_TOKEN matches this database`);
  }
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new StorageError('command_failed', `HTTP ${response.status} ${text.slice(0, 200)}`);
  }
  return response.json();
}

export async function redisCommand(command: unknown[]): Promise<any> {
  const data = (await upstash('', command)) as { result?: any; error?: string };
  if (data.error) throw new StorageError('command_failed', data.error);
  return data.result;
}

/** Quick round trip, for the admin health check. */
export async function redisPing(): Promise<{ ok: true } | { ok: false; reason: string; detail: string }> {
  try {
    const pong = await redisCommand(['PING']);
    return pong === 'PONG' ? { ok: true } : { ok: false, reason: 'command_failed', detail: `unexpected reply ${String(pong)}` };
  } catch (error) {
    if (error instanceof StorageError) return { ok: false, reason: error.reason, detail: error.message };
    return { ok: false, reason: 'unknown', detail: error instanceof Error ? error.message : String(error) };
  }
}

export async function redisPipeline(commands: unknown[][]): Promise<any[]> {
  const data = (await upstash('/pipeline', commands)) as { result: any; error?: string }[];
  const failed = data.find((d) => d.error);
  if (failed) throw new StorageError('command_failed', failed.error!);
  return data.map((d) => d.result);
}

export async function storePayment(payment: PaymentRecord): Promise<void> {
  const hashKey = `payment:${payment.reference}`;
  
  const hsetCommand = ['HSET', hashKey];
  for (const [k, v] of Object.entries(payment)) {
    if (v !== undefined && v !== null) {
      hsetCommand.push(k, String(v));
    }
  }

  const commands = [
    hsetCommand,
    ['ZADD', 'payments:all', String(payment.timestamp), payment.reference],
    ['INCRBYFLOAT', 'stats:total_revenue', String(payment.amountNGN)],
    ['INCR', 'stats:total_payments'],
    ['INCR', `stats:tier:${payment.tier}`],
    ['INCRBY', 'stats:total_credits', String(payment.credits)]
  ];

  await redisPipeline(commands);
}

export async function getRecentPayments(limit: number = 50): Promise<PaymentRecord[]> {
  const references = await redisCommand(['ZREVRANGE', 'payments:all', 0, limit - 1]) as string[];
  if (!references || references.length === 0) return [];

  const pipelineCommands = references.map(ref => ['HGETALL', `payment:${ref}`]);
  const results = await redisPipeline(pipelineCommands);

  return results.map(res => {
    const record: any = {};
    for (let i = 0; i < res.length; i += 2) {
      record[res[i]] = res[i + 1];
    }
    
    return {
      reference: record.reference || '',
      fullName: record.fullName || '',
      email: record.email || '',
      whatsapp: record.whatsapp || '',
      tier: record.tier || '',
      credits: Number(record.credits || 0),
      amountNGN: Number(record.amountNGN || 0),
      couponCode: record.couponCode || '',
      referralCode: record.referralCode,
      referredBy: record.referredBy,
      timestamp: Number(record.timestamp || 0),
    } as PaymentRecord;
  });
}

export async function getStats(): Promise<{ totalRevenue: number; totalPayments: number; totalCredits: number; tierBreakdown: Record<string, number> }> {
  const [revenueStr, paymentsStr, creditsStr] = await redisPipeline([
    ['GET', 'stats:total_revenue'],
    ['GET', 'stats:total_payments'],
    ['GET', 'stats:total_credits']
  ]);

  let cursor = 0;
  const tierKeys: string[] = [];
  do {
    const res = await redisCommand(['SCAN', cursor, 'MATCH', 'stats:tier:*', 'COUNT', 100]);
    cursor = Number(res[0]);
    tierKeys.push(...res[1]);
  } while (cursor !== 0);

  const tierBreakdown: Record<string, number> = {};
  if (tierKeys.length > 0) {
    const tierVals = await redisPipeline(tierKeys.map(k => ['GET', k]));
    tierKeys.forEach((key, idx) => {
      const tierName = key.replace('stats:tier:', '');
      tierBreakdown[tierName] = Number(tierVals[idx] || 0);
    });
  }

  return {
    totalRevenue: Number(revenueStr || 0),
    totalPayments: Number(paymentsStr || 0),
    totalCredits: Number(creditsStr || 0),
    tierBreakdown
  };
}
