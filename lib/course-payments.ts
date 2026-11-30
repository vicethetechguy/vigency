import { getBootcamp, type Bootcamp } from './bootcamps';
import { recordEnrollment } from './enrollments';
import { getUser } from './auth';

/**
 * Paystack checkout for courses. The amount always comes from the stored
 * course, never from the browser, and every payment is re-checked with
 * Paystack's verify API before anyone is enrolled.
 */

export const COURSE_PRODUCT = 'vigency_course';

type PaystackTransaction = {
  status?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  paid_at?: string;
  customer?: { email?: string };
  metadata?: { product_type?: string; bootcamp_id?: string; user_id?: string } | string;
};

export async function startCoursePayment(opts: {
  bootcamp: Bootcamp;
  user: { id: string; email: string; name: string };
  origin: string;
}): Promise<{ authorizationUrl: string; reference: string }> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error('NOT_CONFIGURED');

  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: opts.user.email,
      amount: Math.round(opts.bootcamp.price * 100),
      currency: 'NGN',
      callback_url: `${opts.origin}/dashboard?paid=${encodeURIComponent(opts.bootcamp.id)}`,
      metadata: {
        product_type: COURSE_PRODUCT,
        bootcamp_id: opts.bootcamp.id,
        user_id: opts.user.id,
        full_name: opts.user.name,
        custom_fields: [{ display_name: 'Course', variable_name: 'course', value: opts.bootcamp.title }],
      },
    }),
  });
  const data = (await res.json()) as { status?: boolean; message?: string; data?: { authorization_url?: string; reference?: string } };
  if (!res.ok || !data.status || !data.data?.authorization_url || !data.data.reference) {
    throw new Error(data.message || 'Could not start the secure checkout.');
  }
  return { authorizationUrl: data.data.authorization_url, reference: data.data.reference };
}

/**
 * Confirms a transaction with Paystack and enrols the learner.
 * Safe to call more than once for the same reference (redirect + webhook).
 */
export async function confirmCoursePayment(
  reference: string,
  expectedUserId?: string
): Promise<{ ok: true; bootcampId: string } | { ok: false; reason: string }> {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return { ok: false, reason: 'Payment is not configured.' };
  if (!/^[\w-]{6,100}$/.test(reference)) return { ok: false, reason: 'Invalid payment reference.' };

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; data?: PaystackTransaction };
  const tx = body.data;
  if (!res.ok || !body.status || !tx) return { ok: false, reason: 'We could not confirm this payment yet.' };
  if (tx.status !== 'success') return { ok: false, reason: 'This payment was not completed.' };

  const meta = typeof tx.metadata === 'string' ? safeJson(tx.metadata) : tx.metadata;
  if (meta?.product_type !== COURSE_PRODUCT || !meta.bootcamp_id || !meta.user_id) {
    return { ok: false, reason: 'This payment is not for a course.' };
  }
  if (expectedUserId && meta.user_id !== expectedUserId) return { ok: false, reason: 'This payment belongs to another account.' };

  const [bootcamp, user] = await Promise.all([getBootcamp(meta.bootcamp_id), getUser(meta.user_id)]);
  if (!bootcamp || !user) return { ok: false, reason: 'The course or account no longer exists.' };
  if (tx.currency !== 'NGN' || Number(tx.amount) < Math.round(bootcamp.price * 100)) {
    return { ok: false, reason: 'The amount paid does not match the course price.' };
  }

  await recordEnrollment({
    reference,
    userId: user.id,
    name: user.name,
    email: user.email,
    bootcampId: bootcamp.id,
    courseTitle: bootcamp.title,
    amountNGN: Number(tx.amount) / 100,
    paidAt: tx.paid_at ? Date.parse(tx.paid_at) || Date.now() : Date.now(),
  });
  return { ok: true, bootcampId: bootcamp.id };
}

function safeJson(s: string): any {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
