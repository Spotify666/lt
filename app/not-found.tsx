import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-6 px-5 sm:px-8 mx-auto max-w-[1440px]">
      <p className="label text-mute">404</p>
      <h1 className="font-serif text-6xl leading-none sm:text-8xl">
        This view <span className="italic text-mute">doesn&rsquo;t exist.</span>
      </h1>
      <Link href="/" className="label text-paper underline underline-offset-4">See all work →</Link>
    </main>
  );
}
