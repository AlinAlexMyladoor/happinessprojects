"use client";

import { useSiteState } from "@/components/providers/site-state";
import styles from "./site-footer.module.css";

export function FooterBookButton() {
  const { openEnquiry } = useSiteState();
  return (
    <button
      type="button"
      onClick={() => openEnquiry({ kind: "TOUR" })}
      className={styles.cta}
    >
      Book Your Journey<b aria-hidden="true">→</b>
    </button>
  );
}

export function FooterEnquiryLink() {
  const { openEnquiry } = useSiteState();
  return (
    <button
      type="button"
      onClick={() => openEnquiry({ kind: "TOUR" })}
    >
      Enquiry
    </button>
  );
}
