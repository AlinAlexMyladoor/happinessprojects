"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { inr } from "./money";

type Vehicle = { id: string; name: string; used: number };

export function FleetList({ fleet, days }: { fleet: Vehicle[]; days: number }) {
  const [expanded, setExpanded] = useState(false);
  const Toggle = expanded ? ChevronUp : ChevronDown;
  return <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 className="text-lg font-bold">Vehicle utilisation</h2>
        <p className="text-sm text-slate-600">{fleet.filter(v => v.used).length} of {fleet.length} vehicles used · {days} days</p>
      </div>
      {fleet.length > 5 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-sm font-bold text-emerald hover:underline">
        {expanded ? "Show top 5" : `View all ${fleet.length}`} <Toggle size={16} />
      </button>}
    </div>
    <ul className="mt-5 space-y-4 text-sm">
      {(expanded ? fleet : fleet.slice(0, 5)).map(({ id, name, used }) => {
        const pct = Math.round(used / days * 100);
        return <li key={id}>
          <div className="mb-1.5 flex items-baseline gap-2">
            <span className="mr-auto font-semibold">{name}</span>
            <span className="shrink-0 text-xs text-slate-600">{used} {used === 1 ? "day" : "days"}</span>
            <strong className="w-11 shrink-0 text-right">{pct}%</strong>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#edf1ef]">
            <div className="h-full rounded-full bg-[#168667]" style={{ width: `${pct}%` }} />
          </div>
        </li>;
      })}
      {!fleet.length && <li>No vehicles in the fleet.</li>}
    </ul>
  </>;
}

const amounts = { quoted: "Quoted", received: "Received", costs: "Costs", margin: "Margin" };
type Amount = keyof typeof amounts;
const keys = Object.keys(amounts) as Amount[];
type Booking = Record<Amount, bigint> & { id: string; name: string; ref: string; date: string };

export function BookingList({ rows }: { rows: Booking[] }) {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = rows.filter(row => `${row.ref} ${row.name}`.toLowerCase().includes(query));

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-bold">Booking profitability <span className="text-sm text-slate-600" aria-live="polite">({matches.length})</span></h2>
        <p className="text-sm text-slate-600">Margin is the quoted amount minus trip costs.</p>
      </div>
      {!!rows.length && <div className="w-full sm:w-72">
        <input className="w-full border text-sm" type="search" aria-label="Search by customer or booking reference" placeholder="Search customer or reference"
          value={search} onChange={event => setSearch(event.target.value)} />
      </div>}
    </div>
    {matches.length ? <div className="overflow-x-auto rounded-b-2xl">
      <table className="block w-full text-left text-sm lg:table">
        <thead className="hidden lg:table-header-group">
          <tr><th>Booking</th><th>Trip start</th>{keys.map(k => <th key={k} className="text-right">{amounts[k]}</th>)}</tr>
        </thead>
        <tbody className="block divide-y divide-navy/10 lg:table-row-group">
          {matches.map(row => <tr key={row.id} className="grid grid-cols-2 border-t border-navy/10 lg:table-row">
            <td className="![overflow-wrap:anywhere]">
              <Link className="font-bold text-emerald underline underline-offset-4" href={`/admin/bookings/${row.id}`}>{row.ref}</Link>
              <p className="mt-1 text-slate-600">{row.name}</p>
            </td>
            <td className="text-right lg:text-left">{row.date}</td>
            {keys.map(k => <td key={k} className={`![overflow-wrap:anywhere] lg:text-right ${k === "margin" ? row.margin < 0n ? "font-bold text-red-700" : "font-bold text-emerald" : ""}`}>
              <span className="block text-xs text-slate-600 lg:hidden">{amounts[k]}</span>{inr(row[k])}
            </td>)}
          </tr>)}
        </tbody>
      </table>
    </div> : <div className="border-t p-6 text-center text-sm text-slate-600">
      {query ? <>No matching bookings. <button className="font-bold text-emerald underline" onClick={() => setSearch("")}>Clear search</button></>
        : "No quoted bookings with a vehicle assigned this month."}
    </div>}
  </>;
}
