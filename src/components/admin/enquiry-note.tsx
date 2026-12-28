"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { changeEnquiryNoteAction } from "@/app/admin/(panel)/ops-actions";
import { OpForm } from "./op-form";
import styles from "./record-detail.module.css";

export function EnquiryNote({ enquiryId, noteId, body, date }: { enquiryId: string; noteId: string; body: string; date: string }) {
  const [mode, setMode] = useState<"edit" | "delete" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  useEffect(() => {
    if (mode && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [mode]);

  const close = () => dialog.current?.close();
  return (
    <li className={styles.note}>
      <p>{body}</p>
      <div className={styles.noteMeta}>
        <span>{date}</span>
        <div className={styles.noteActions}>
          <button type="button" onClick={() => setMode("edit")}><Pencil size={14} aria-hidden /> Edit<span className="sr-only"> note</span></button>
          <button type="button" onClick={() => setMode("delete")}><Trash2 size={14} aria-hidden /> Delete<span className="sr-only"> note</span></button>
        </div>
      </div>
      <dialog ref={dialog} aria-labelledby={title} className={styles.noteDialog} onClose={() => setMode(null)}>
        {mode && (
          <>
            <h3 id={title} className="font-display">{mode === "edit" ? "Edit note" : "Delete note?"}</h3>
            <OpForm key={mode} action={changeEnquiryNoteAction} hidden={{ id: enquiryId, noteId, operation: mode }}
              submit={mode === "edit" ? "Save changes" : "Delete note"} tone={mode === "edit" ? "primary" : "danger"}
              onSuccess={close} className={styles.noteDialogForm}
              secondaryAction={<button type="button" className="btn-ghost" onClick={close} autoFocus={mode === "delete"}>Cancel</button>}>
              {mode === "edit"
                ? <textarea name="body" defaultValue={body} required maxLength={2000} rows={4} aria-label="Edit note text" autoFocus />
                : <p>This note will be permanently deleted.</p>}
            </OpForm>
          </>
        )}
      </dialog>
    </li>
  );
}
