import { Logo } from "./Logo";

export function InfoPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-[760px] flex-col gap-6 px-4 py-8 sm:px-6">
      <Logo />
      <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
      <div className="flex flex-col gap-4 leading-relaxed text-muted">{children}</div>
    </main>
  );
}
