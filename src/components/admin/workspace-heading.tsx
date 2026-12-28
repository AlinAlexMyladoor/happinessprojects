import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./workspace.module.css";

export const workspaceField = "h-11 w-full rounded-lg border border-navy/15 bg-white px-3 text-sm text-navy";

export function WorkspaceHeading({ Icon, title, children, action }: { Icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        <span><Icon size={28} aria-hidden /></span>
        <div><h1 className="font-display">{title}</h1>{children && <div className={styles.subtitle}>{children}</div>}</div>
      </div>
      {action}
    </header>
  );
}

export function PanelHeading({ Icon, title }: { Icon: LucideIcon; title: string }) {
  return <h2 className={`font-display ${styles.panelHeading}`}><span><Icon size={19} aria-hidden /></span><strong>{title}</strong></h2>;
}
