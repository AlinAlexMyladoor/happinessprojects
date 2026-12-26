import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center text-navy">
      <h1 className="font-display text-display-md font-medium">Page not found</h1>
      <Link href="/" className="btn-primary mt-8">Back to Home</Link>
    </main>
  );
}
