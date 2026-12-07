import Portfolio from "@/components/Portfolio";
import { compose } from "@/lib/order";
import { getData } from "@/lib/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

async function findView(slug: string) {
  const data = await getData();
  const view = data.views.find((v) => v.slug === slug.toLowerCase());
  return { data, view };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { data, view } = await findView(slug);
  if (!view) return {};
  return {
    title: { absolute: `${data.profile.name} — ${data.profile.role} · ${view.label}` },
    description: view.note || data.profile.intro,
    robots: { index: false, follow: false },
  };
}

export default async function ViewPage({ params }: Params) {
  const { slug } = await params;
  const { data, view } = await findView(slug);
  if (!view) notFound();
  return (
    <Portfolio
      profile={data.profile}
      composed={compose(data, { groups: view.groups, featured: view.featured })}
      viewLabel={view.label}
      viewNote={view.note}
    />
  );
}
