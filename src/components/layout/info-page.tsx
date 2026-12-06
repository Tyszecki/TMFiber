import { Container } from "@/components/ui/container";
import { TechLabel } from "@/components/ui/tech-label";

export function InfoPage({ label, title, intro, children }: { label: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-4xl py-12">
      <TechLabel>{label}</TechLabel>
      <h1 className="mt-2 mb-4">{title}</h1>
      {intro ? <p className="mb-8 max-w-prose text-bone-300">{intro}</p> : null}
      <div className="space-y-10">{children}</div>
    </Container>
  );
}

export function InfoSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-graphite-700 pt-8">
      <h2 id={id} className="mb-4 text-2xl">
        {title}
      </h2>
      <div className="max-w-prose space-y-3 text-bone-100">{children}</div>
    </section>
  );
}
