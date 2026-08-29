/**
 * Payme/Click checkout redirect link construction.
 *
 * These follow the long-standing, widely-documented public checkout link
 * formats for both providers (Payme's base64-encoded "m=...;ac.*=...;a=..."
 * query, Click's "my.click.uz/services/pay" redirect). They are NOT
 * generated from live, current official documentation — per project policy,
 * do not treat this as a verified integration. Before relying on this in
 * production: log into the Payme and Click merchant dashboards, confirm the
 * exact parameter names/order their current docs specify (particularly
 * Click's transaction-id query param, which has varied across integration
 * guide revisions), and update this file accordingly.
 *
 * The webhook handlers this must stay consistent with are
 * apps/web/src/app/api/payments/payme/route.ts (expects account.project_id)
 * and apps/web/src/app/api/payments/click/route.ts (expects
 * merchant_trans_id) — both use the project id as the account reference.
 */

export function buildPaymeCheckoutUrl(projectId: string, amountUzs: number): string | null {
  const merchantId = process.env.NEXT_PUBLIC_PAYME_MERCHANT_ID;
  if (!merchantId || merchantId === 'your_payme_merchant_id') return null;

  const returnUrl = `${window.location.origin}/cabinet/payments`;
  const amountTiyin = Math.round(amountUzs * 100);
  const params = [
    `m=${merchantId}`,
    `ac.project_id=${projectId}`,
    `a=${amountTiyin}`,
    `c=${encodeURIComponent(returnUrl)}`,
  ].join(';');

  const encoded = typeof window !== 'undefined' ? window.btoa(params) : Buffer.from(params).toString('base64');
  return `https://checkout.paycom.uz/${encoded}`;
}

export function buildClickCheckoutUrl(projectId: string, amountUzs: number): string | null {
  const serviceId = process.env.NEXT_PUBLIC_CLICK_SERVICE_ID;
  const merchantId = process.env.NEXT_PUBLIC_CLICK_MERCHANT_ID;
  if (!serviceId || !merchantId || serviceId === 'your_click_service_id') return null;

  const returnUrl = `${window.location.origin}/cabinet/payments`;
  const params = new URLSearchParams({
    service_id: serviceId,
    merchant_id: merchantId,
    amount: String(amountUzs),
    transaction_param: projectId,
    return_url: returnUrl,
  });

  return `https://my.click.uz/services/pay?${params.toString()}`;
}
