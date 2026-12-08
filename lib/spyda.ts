export type SpydaCoupon = {
  id: string;
  code: string;
  credit_amount: number;
  status: string;
  created_at: string;
};

/** Asks Spyda to create a real credit code (Spyda's own generate_coupon function). */
export async function generateSpydaCoupon(creditAmount: number): Promise<SpydaCoupon> {
  const supabaseUrl = process.env.SPYDA_SUPABASE_URL;
  const serviceKey = process.env.SPYDA_SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    throw new Error('Spyda Supabase credentials missing');
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/generate_coupon`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_credit_amount: creditAmount }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Spyda Supabase error: ${response.status} ${errorText}`);
    throw new Error(`Spyda Supabase error: ${response.status}`);
  }

  return response.json();
}
