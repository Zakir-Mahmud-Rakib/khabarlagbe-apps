import { taka } from './theme';
import { dmy } from './acc';

const sign = (n) => (n < 0 ? `(${taka(-n)})` : taka(n));
export const DRAFT = 'Draft, not audited. Income tax and VAT are left blank for the tax adviser.';
// each statement as plain rows, shared by the screen, the A4 print, CSV and the loan pack
export function build(which, p) {
  const fy = p.fy.label;
  if (which === 'trial') {
    const t = p.trial;
    return { title: 'TRIAL BALANCE', heading: `As at ${dmy(t.asOf)}`, columns: [['code', 'Code'], ['name', 'Account'], ['dr', 'Debit', true], ['cr', 'Credit', true]], rows: t.rows.map((r) => ({ code: r.code, name: r.name, dr: r.dr ? taka(r.dr) : '', cr: r.cr ? taka(r.cr) : '' })), total: { name: 'Total', dr: taka(t.totalDr), cr: taka(t.totalCr) }, check: t.balanced ? `Balanced: debit ${taka(t.totalDr)} = credit ${taka(t.totalCr)}` : `NOT balanced: debit ${taka(t.totalDr)}, credit ${taka(t.totalCr)}` };
  }
  if (which === 'pl') {
    const x = p.pl;
    const rows = [{ name: 'Revenue', _sub: true }, ...x.income.map((r) => ({ name: `${r.code} ${r.name}`, amount: taka(r.amount) })), { name: 'Total revenue', amount: taka(x.totalIncome), _strong: true }, { name: 'Expenses', _sub: true }, ...x.expenses.map((r) => ({ name: `${r.code} ${r.name}`, amount: taka(r.amount) })), { name: 'Total expenses', amount: taka(x.totalExpenses), _strong: true }, { name: 'Profit before income tax', amount: sign(x.profit), _strong: true }, { name: 'Income tax expense', amount: '' }, { name: x.profit >= 0 ? 'Net profit for the period' : 'Net loss for the period', amount: sign(x.profit), _strong: true }];
    return { title: 'STATEMENT OF PROFIT OR LOSS', heading: `For the period ${dmy(x.from)} to ${dmy(x.to)} (financial year ${fy})`, columns: [['name', 'Particulars'], ['amount', 'Amount (৳)', true]], rows };
  }
  if (which === 'position') {
    const x = p.position;
    const rows = [{ name: 'ASSETS', _sub: true }, ...x.assets.map((r) => ({ name: r.name, amount: taka(r.amount) })), { name: 'Total assets', amount: taka(x.totalAssets), _strong: true }, { name: 'LIABILITIES', _sub: true }, ...x.liabilities.map((r) => ({ name: r.name, amount: taka(r.amount) })), { name: 'Total liabilities', amount: taka(x.totalLiabilities), _strong: true }, { name: 'EQUITY', _sub: true }, ...x.equity.map((r) => ({ name: r.name, amount: sign(r.amount) })), { name: 'Total equity', amount: sign(x.totalEquity), _strong: true }, { name: 'Total liabilities and equity', amount: sign(x.totalLiabilities + x.totalEquity), _strong: true }];
    return { title: 'STATEMENT OF FINANCIAL POSITION', heading: `As at ${dmy(x.asOf)}`, columns: [['name', 'Particulars'], ['amount', 'Amount (৳)', true]], rows, check: x.balanced ? 'Balanced: assets = liabilities + equity' : 'NOT balanced: assets differ from liabilities + equity' };
  }
  if (which === 'cash') {
    const x = p.cash;
    const sec = (name, s) => [{ name, _sub: true }, ...s.rows.map((r) => ({ name: r.name, amount: sign(r.amount) })), { name: `Net cash from ${name.toLowerCase()}`, amount: sign(s.total), _strong: true }];
    const rows = [...sec('Operating activities', x.operating), ...sec('Investing activities', x.investing), ...sec('Financing activities', x.financing), { name: 'Net change in cash and bank', amount: sign(x.net), _strong: true }, { name: 'Cash and bank at the start', amount: sign(x.opening) }, { name: 'Cash and bank at the end', amount: sign(x.closing), _strong: true }];
    return { title: 'STATEMENT OF CASH FLOWS', heading: `For the period ${dmy(x.from)} to ${dmy(x.to)}. Direct method over all money accounts`, columns: [['name', 'Particulars'], ['amount', 'Amount (৳)', true]], rows, check: x.balanced ? 'Reconciled: opening cash + net change = closing cash' : 'NOT reconciled with the money accounts' };
  }
  const x = p.equity;
  return { title: 'STATEMENT OF CHANGES IN EQUITY', heading: `For the period ${dmy(x.from)} to ${dmy(x.to)}`, columns: [['name', 'Particulars'], ['amount', 'Amount (৳)', true]], rows: [{ name: 'Equity at the start', amount: sign(x.opening), _strong: true }, { name: 'Capital put in by the owner', amount: sign(x.capitalIn) }, { name: 'Profit or loss for the period', amount: sign(x.profit) }, { name: 'Other movements (drawings, adjustments)', amount: sign(x.other) }, { name: 'Equity at the end', amount: sign(x.closing), _strong: true }] };
}

