import { fromPaise } from "@/lib/money";

export function inr(value: bigint) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", minimumFractionDigits: 0,
  }).format(fromPaise(value));
}
