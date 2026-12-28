import { fromPaise } from "@/lib/money";
import Link from "next/link";
import { Banknote, ChartNoAxesCombined, Coins, Download, FileText, Plus, Wallet } from "lucide-react";
import { PanelHeading, WorkspaceHeading, workspaceField as fieldCls } from "@/components/admin/workspace-heading";
import styles from "@/components/admin/workspace.module.css";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { summary } from "@/server/finance";
import { can } from "@/lib/permissions";
import { fmtDate } from "@/lib/format";
import { OpForm } from "@/components/admin/op-form";
import { expenseAction } from "../fin-actions";

export const metadata = { title: "Finance", robots: { index: false } };
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default async function Finance({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const user = await requirePermission("users.manage"); const sp = await searchParams;
  const m = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m ?? "") ? sp.m! : new Date().toISOString().slice(0, 7);
  const from = new Date(`${m}-01T00:00:00Z`); const to = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + 1, 1));
  const shift = (n: number) => { const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + n, 1)); return d.toISOString().slice(0, 7); };
  const [s, pays, exps, vehicles] = await Promise.all([summary(from, to),
    db().payment.findMany({ where: { ...nullOrMissing("voidedAt"), receivedOn: { gte: from, lt: to } }, orderBy: { receivedOn: "desc" }, include: { booking: { select: { id: true, ref: true } } } }),
    db().expense.findMany({ where: { ...nullOrMissing("voidedAt"), spentOn: { gte: from, lt: to } }, orderBy: { spentOn: "desc" }, include: { booking: { select: { id: true, ref: true } } } }),
    db().vehicle.findMany({ where: nullOrMissing("deletedAt"), orderBy: { name: "asc" }, select: { id: true, name: true } })]);
  const today = new Date().toISOString().slice(0, 10);
  return (<div className={styles.page}>
    <WorkspaceHeading Icon={Coins} title="Finance" action={<a href={`/admin/finance-export?m=${m}`} className={styles.linkButton}><Download size={16} aria-hidden /> Download CSV</a>}>
      Track payments, expenses and outstanding balances.
    </WorkspaceHeading>
    <div className="flex items-center gap-2 text-sm font-semibold"><Link href={`?m=${shift(-1)}`} className="btn-ghost !h-9 !px-3" aria-label="Previous month">←</Link><span className="min-w-28 text-center text-base">{from.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })}</span><Link href={`?m=${shift(1)}`} className="btn-ghost !h-9 !px-3" aria-label="Next month">→</Link>
    </div>
    <dl className={styles.metrics}>{[
      { label: "Received", value: s.received, Icon: Banknote },
      { label: "Expenses", value: s.spent, Icon: Wallet },
      { label: "Net cash", value: s.net, Icon: ChartNoAxesCombined },
      { label: "Outstanding on open quotes · all time", value: s.outstanding, Icon: FileText },
    ].map(({ label, value, Icon }) => <div key={label} className={`${styles.card} ${styles.metric}`}><span className={styles.metricIcon}><Icon size={20} aria-hidden /></span><div><dt>{label}</dt><dd>{inr(value)}</dd></div></div>)}</dl>
    <div className={styles.twoColumns}>
      <section className={styles.card}><PanelHeading Icon={Banknote} title={`Payments (${pays.length})`} /><ul className="mt-2 divide-y divide-navy/10 text-sm">{pays.map((p) => <li key={p.id} className="flex justify-between gap-2 py-2"><span>{fmtDate(p.receivedOn, true)} · <Link className="font-semibold text-emerald" href={`/admin/bookings/${p.booking.id}`}>{p.booking.ref}</Link> · {p.method.replace("_", " ").toLowerCase()}</span><b className={styles.amount}>{inr(fromPaise(p.amountPaise))}</b></li>)}{pays.length === 0 && <li className={styles.empty}><Wallet size={55} aria-hidden />None this month.</li>}</ul></section>
      <section className={styles.card}><PanelHeading Icon={Wallet} title={`Expenses (${exps.length})`} /><ul className="mt-2 divide-y divide-navy/10 text-sm">{exps.map((x) => <li key={x.id} className="flex justify-between gap-2 py-2"><span>{fmtDate(x.spentOn, true)} · {x.category}{x.booking && <> · <Link className="font-semibold text-emerald" href={`/admin/bookings/${x.booking.id}`}>{x.booking.ref}</Link></>}</span><b className={styles.amount}>{inr(fromPaise(x.amountPaise))}</b></li>)}{exps.length === 0 && <li className={styles.empty}><Wallet size={55} aria-hidden />None this month.</li>}</ul>
        {s.byCategory.length > 0 && <p className="mt-3 text-xs text-navy/60">By category: {s.byCategory.map((c) => `${c.category} ${inr(c.amount)}`).join(" · ")}</p>}</section></div>
    {can(user.role, "finance.write") && <section className={styles.card}><PanelHeading Icon={Plus} title="Add general expense" /><p className={styles.securityCopy}>Record workshop, insurance, and other expenses shared across bookings.</p>
      <OpForm action={expenseAction} hidden={{ bookingId: "", note: "" }} submit="Add expense" className={`mt-3 ${styles.formGrid} ${styles.expenseForm}`}><label className="text-xs">Category<select name="category" className={fieldCls}>{["Maintenance", "Insurance", "Fuel", "Salary", "Office", "Other"].map((c) => <option key={c}>{c}</option>)}</select></label><label className="text-xs">Vehicle (optional)<select name="vehicleId" className={fieldCls}><option value="">—</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label><label className="text-xs">Amount ₹<input name="amount" required inputMode="decimal" className={fieldCls} /></label><label className="text-xs">Date<input type="date" name="spentOn" required max={today} defaultValue={today} className={fieldCls} /></label></OpForm></section>}
  </div>);
}
