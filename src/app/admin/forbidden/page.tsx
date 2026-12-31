import Link from "next/link";
export default function Forbidden() {
  return (<main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ivory p-6 text-center">
    <h1 className="font-display text-[clamp(2.25rem,8vw,3rem)] text-navy">No access</h1><p className="max-w-sm text-pretty text-navy-500">Your role doesn&rsquo;t include this area. Ask the owner if you need it.</p>
    <Link href="/admin" className="btn-primary min-h-11">Back to dashboard</Link></main>);
}
