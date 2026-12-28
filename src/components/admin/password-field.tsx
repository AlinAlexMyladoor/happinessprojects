"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import styles from "./workspace.module.css";

export function PasswordField({ name, label, autoComplete, minLength }: {
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className={styles.passwordField}>
      <label>
        {label}
        <input name={name} type={visible ? "text" : "password"} autoComplete={autoComplete}
          minLength={minLength} required className="h-11 w-full rounded-lg border border-navy/15 bg-white px-3 text-sm" />
      </label>
      <button type="button" onClick={() => setVisible(!visible)} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}>
        <Icon size={17} aria-hidden />
      </button>
    </div>
  );
}
