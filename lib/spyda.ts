export type SpydaCoupon = {
  id: string;
  code: string;
  credit_amount: number;
  status: string;
  created_at: string;
};

/** Spyda said no, or could not be reached. `message` is safe to show admins (no keys). */
export class SpydaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SpydaError';
  }
}

function spydaSettings(): { url: string; key: string } {
  const url = process.env.SPYDA_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = process.env.SPYDA_SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new SpydaError(
      `Spyda settings missing at your host: SPYDA_SUPABASE_URL ${url ? 'is set' : 'is missing'}, SPYDA_SUPABASE_SERVICE_ROLE_KEY ${key ? 'is set' : 'is missing'}.`
    );
  }
  return { url, key };
}

/** Reads the code out of whatever shape generate_coupon returns (object, list of rows, or plain text). */
function readCoupon(data: unknown, creditAmount: number): SpydaCoupon | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (typeof row === 'string' && row.trim()) {
    return { id: row.trim(), code: row.trim(), credit_amount: creditAmount, status: 'active', created_at: new Date().toISOString() };
  }
  if (row && typeof row === 'object') {
    const r = row as Record<string, unknown>;
    const code = r.code ?? r.coupon_code ?? r.generate_coupon;
    if (typeof code === 'string' && code.trim()) {
      return {
        id: String(r.id ?? code),
        code: code.trim(),
        credit_amount: Number(r.credit_amount ?? creditAmount),
        status: String(r.status ?? 'active'),
        created_at: String(r.created_at ?? new Date().toISOString()),
      };
    }
  }
  return null;
}

/** Asks Spyda to create a real credit code (Spyda's own generate_coupon function). */
export async function generateSpydaCoupon(creditAmount: number, creditKind?: string): Promise<SpydaCoupon> {
  const { url, key } = spydaSettings();
  let response: Response;
  try {
    response = await fetch(`${url}/rest/v1/rpc/generate_coupon`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      // Spyda's generate_coupon takes p_credit_amount. Set SPYDA_COUPON_HAS_TYPE=true once it also accepts p_credit_type.
      body: JSON.stringify(
        process.env.SPYDA_COUPON_HAS_TYPE === 'true' && creditKind ? { p_credit_amount: creditAmount, p_credit_type: creditKind } : { p_credit_amount: creditAmount }
      ),
      cache: 'no-store',
    });
  } catch (error) {
    const reason = error instanceof Error ? (error.cause instanceof Error ? error.cause.message : error.message) : String(error);
    throw new SpydaError(`Can’t reach Spyda (${reason}). Check SPYDA_SUPABASE_URL.`);
  }

  const text = await response.text();
  if (!response.ok) {
    console.error(`Spyda Supabase error: ${response.status} ${text}`);
    let detail = text.slice(0, 300);
    try {
      const j = JSON.parse(text) as { message?: string; hint?: string; details?: string };
      detail = [j.message, j.details, j.hint].filter(Boolean).join(' ') || detail;
    } catch {
      /* not JSON */
    }
    if (response.status === 401 || response.status === 403) {
      throw new SpydaError(`Spyda refused the key (HTTP ${response.status}). SPYDA_SUPABASE_SERVICE_ROLE_KEY must be the service_role key of the Spyda project. ${detail}`);
    }
    if (response.status === 404) {
      throw new SpydaError(`Spyda has no generate_coupon function that takes p_credit_amount (HTTP 404). ${detail}`);
    }
    throw new SpydaError(`Spyda rejected the request (HTTP ${response.status}): ${detail}`);
  }

  let data: unknown = text;
  try {
    data = JSON.parse(text);
  } catch {
    /* plain text */
  }
  const coupon = readCoupon(data, creditAmount);
  if (!coupon) {
    console.error('Spyda generate_coupon returned an unexpected shape', text.slice(0, 300));
    throw new SpydaError(`Spyda answered, but without a code Vigency recognises: ${text.slice(0, 160)}`);
  }
  return coupon;
}

/** For the admin system check: are the Spyda settings there, and does the project answer? (Creates nothing.) */
export async function spydaReachable(): Promise<{ ok: true } | { ok: false; detail: string }> {
  try {
    const { url, key } = spydaSettings();
    const res = await fetch(`${url}/rest/v1/`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' });
    if (res.status === 401 || res.status === 403) return { ok: false, detail: `Spyda refused the key (HTTP ${res.status}).` };
    return res.ok ? { ok: true } : { ok: false, detail: `Spyda answered HTTP ${res.status}.` };
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? (error.cause instanceof Error ? error.cause.message : error.message) : String(error) };
  }
}

export type SpydaCodeState = { state: 'unused' | 'used' | 'unknown'; usedAt?: string };

const USED_STATUSES = new Set(['used', 'redeemed', 'claimed', 'consumed', 'inactive', 'spent', 'funded']);

/** Reads one Spyda coupon row and decides whether it has been redeemed in Spyda. */
function readState(row: Record<string, unknown>): SpydaCodeState {
  const when = [row.redeemed_at, row.used_at, row.claimed_at, row.consumed_at].find((v) => typeof v === 'string' && v) as string | undefined;
  const flag = [row.is_used, row.used, row.redeemed, row.is_redeemed, row.claimed].some((v) => v === true);
  const by = [row.redeemed_by, row.used_by, row.claimed_by].some((v) => v !== null && v !== undefined && v !== '');
  const status = typeof row.status === 'string' ? row.status.toLowerCase() : '';
  const usesLeft = typeof row.uses_left === 'number' ? row.uses_left : typeof row.remaining_uses === 'number' ? row.remaining_uses : null;
  if (when || flag || by || USED_STATUSES.has(status) || usesLeft === 0) return { state: 'used', usedAt: when };
  return { state: 'unused' };
}

/**
 * Asks Spyda (read only) whether each code has been redeemed there.
 * Looks codes up in Spyda's coupon table (SPYDA_COUPON_TABLE, default "coupons").
 * Anything Spyda can't answer comes back "unknown", and the page shows the code as before.
 */
export async function spydaCodeStates(codes: string[]): Promise<Record<string, SpydaCodeState>> {
  const out: Record<string, SpydaCodeState> = Object.fromEntries(codes.map((c) => [c, { state: 'unknown' } as SpydaCodeState]));
  if (!codes.length) return out;
  let settings: { url: string; key: string };
  try {
    settings = spydaSettings();
  } catch {
    return out;
  }
  const table = (process.env.SPYDA_COUPON_TABLE || 'coupons').replace(/[^a-z0-9_]/gi, '');
  const list = codes.map((c) => `"${c.replace(/["\\]/g, '')}"`).join(',');
  try {
    const res = await fetch(`${settings.url}/rest/v1/${table}?select=*&code=in.(${encodeURIComponent(list)})`, {
      headers: { apikey: settings.key, Authorization: `Bearer ${settings.key}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      console.error(`Spyda coupon lookup failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
      return out;
    }
    const rows = (await res.json()) as Record<string, unknown>[];
    for (const row of Array.isArray(rows) ? rows : []) {
      if (typeof row.code === 'string' && row.code in out) out[row.code] = readState(row);
    }
  } catch (error) {
    console.error('Spyda coupon lookup failed', error);
  }
  return out;
}
