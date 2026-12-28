import Link from "next/link";
import { ChevronDown, ClipboardCheck, ListChecks } from "lucide-react";
import styles from "@/components/admin/schedule.module.css";
import { requirePermission } from "@/server/auth/session";
import { db, nullOrMissing } from "@/server/db";
import { fmtDate, istDay } from "@/lib/format";
import { OpForm } from "@/components/admin/op-form";
import { taskAction, taskDoneAction } from "../crm-actions";

const fieldCls = "h-10 w-full rounded-lg border border-navy/15 bg-white px-3 text-sm text-navy";

export const metadata = { title: "Follow-ups", robots: { index: false } };

export default async function Tasks({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requirePermission("tasks.write"); const all = (await searchParams).show === "done";
  const tasks = await db().followUpTask.findMany({ where: all ? { doneAt: { isSet: true, not: null } } : nullOrMissing("doneAt"), orderBy: all ? { doneAt: "desc" } : { dueOn: "asc" }, take: 200, include: { enquiry: { select: { id: true, ref: true } }, booking: { select: { id: true, ref: true } } } });
  const todayStr = istDay(new Date());
  const today = new Date(todayStr);
  return (<div className={styles.page}>
    <header className={styles.header}><div className={styles.heading}><span><ListChecks size={25} aria-hidden /></span><div><h1 className="font-display">Follow-ups</h1><p>Set reminders for customer calls and booking updates.</p></div></div></header>
    <details open className={`${styles.card} ${styles.entry} ${styles.taskEntry}`}>
      <summary><ChevronDown size={17} aria-hidden /> Add a follow-up</summary>
      <OpForm resetOnSuccess action={taskAction} submit="Add task" className={styles.taskForm}>
        <label className="text-sm">Task<input name="title" required minLength={2} maxLength={200} placeholder="Call back about Munnar dates" className={fieldCls} /></label>
        <label className="text-sm">Due date<input type="date" name="dueOn" required defaultValue={todayStr} className={fieldCls} /></label>
        <label className="text-sm">Reference (optional)<input name="ref" maxLength={30} placeholder="HP-2026-000012" className={fieldCls} /></label>
      </OpForm>
    </details>
    <nav className={styles.segments} aria-label="Follow-up status"><Link href="/admin/tasks" aria-current={!all ? "page" : undefined}>Open</Link><Link href="?show=done" aria-current={all ? "page" : undefined}>Completed</Link></nav>
    <ul className={`divide-y divide-navy/10 ${styles.card}`}>{tasks.map((t) => { const late = !t.doneAt && t.dueOn < today; return (
      <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span><b className={t.doneAt ? "line-through text-navy/50" : ""}>{t.title}</b><span className={`ml-2 text-xs ${late ? "font-bold text-coral-600" : "text-navy/60"}`}>{late ? "Overdue · " : ""}due {fmtDate(t.dueOn, true)}</span>{t.enquiry && <> · <Link className="text-xs font-semibold text-emerald" href={`/admin/enquiries/${t.enquiry.id}`}>{t.enquiry.ref}</Link></>}{t.booking && <> · <Link className="text-xs font-semibold text-emerald" href={`/admin/bookings/${t.booking.id}`}>{t.booking.ref}</Link></>}</span>
        <OpForm action={taskDoneAction} hidden={{ id: t.id, ...(t.doneAt ? { undo: "1" } : {}) }} submit={t.doneAt ? "Reopen" : "Mark done"} tone="ghost" /></li>); })}
      {tasks.length === 0 && <li className={styles.empty}><span className={styles.emptyIcon}><ClipboardCheck size={48} aria-hidden /></span><h2 className="font-display text-2xl">{all ? "Nothing completed yet" : "All caught up"}</h2><p>{all ? "Completed follow-ups will appear here." : "No pending follow-ups at the moment."}</p></li>}</ul></div>);
}
