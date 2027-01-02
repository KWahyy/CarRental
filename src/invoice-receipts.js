// Allocate in cents before period filtering. Never guess the date of a missing payment.
export function invoiceReceipts(invoice, rows = []) {
  const cents = n => Math.max(0, Math.round((Number(n)||0)*100));
  const cap = cents(invoice.subtotal);
  const paid = Math.min(cap,cents(invoice.amount_paid));
  const refunded = invoice.status === 'refunded';
  const receipts = [];
  if (['void','draft'].includes(invoice.status) || refunded)
    return {receipts, discrepancy:0};
  let net = 0;
  const ordered = [...rows].sort((a,b)=> String(a.paid_at).localeCompare(String(b.paid_at)) ||
    String(a.id).localeCompare(String(b.id)));
  for (const row of ordered) {
    const value = cents(row.amount);
    const amount = Math.min(cap-net,value);
    net += amount;
    if (amount) receipts.push({amount:amount/100,paid_at:row.paid_at});
  }
  const gap = invoice.amount_paid == null ? 0 : paid-net;
  const date = invoice.paid_at || (!rows.length && invoice.updated_at);
  if (gap>0 && date) receipts.push({amount:gap/100,paid_at:date,legacy:true});
  return {receipts,discrepancy:rows.length || !date ? gap/100 : 0};
}
