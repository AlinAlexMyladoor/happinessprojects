"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import styles from "./enquiries.module.css";

export function EnquiryFilters({ query, status }: { query: string; status: string }) {
  const router = useRouter();
  const [text, setText] = useState(query);
  const [selected, setSelected] = useState(status);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(value: string, nextStatus: string, delay = 0) {
    clearTimeout(timer.current);
    const update = () => {
      const params = new URLSearchParams({ status: nextStatus });
      if (value.trim()) params.set("q", value.trim());
      startTransition(() => router.replace(`/admin/enquiries?${params}`, { scroll: false }));
    };
    if (delay) timer.current = setTimeout(update, delay);
    else update();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(text, selected);
  }

  return (
    <form action="/admin/enquiries" onSubmit={submit} className={styles.filters} role="search" aria-label="Filter enquiries" aria-busy={pending}>
      <div className={styles.search}>
        <Search size={19} aria-hidden />
        <input name="q" value={text} maxLength={80} placeholder="Reference, name, phone or destination" aria-label="Search enquiries"
          onChange={(event) => {
            const value = event.target.value;
            setText(value);
            apply(value, selected, value.trim() ? 230 : 0);
          }} />
        {text && <button type="button" aria-label="Clear search" onClick={() => {
          setText("");
          apply("", selected);
        }}><X size={17} aria-hidden /></button>}
      </div>
      <select name="status" value={selected} aria-label="Filter status" onChange={(event) => {
        const value = event.target.value;
        setSelected(value);
        apply(text, value);
      }}>
        <option value="all">All statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option>
      </select>
    </form>
  );
}
