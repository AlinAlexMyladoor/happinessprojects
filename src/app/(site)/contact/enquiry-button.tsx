"use client";

import { useSiteState } from "@/components/providers/site-state";

export function EnquiryButton() {
  const { openEnquiry } = useSiteState();

  return (
    <button type="button" className="btn-ghost-light" aria-haspopup="dialog" onClick={() => openEnquiry()}>
      Send an enquiry
    </button>
  );
}
