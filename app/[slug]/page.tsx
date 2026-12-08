import Portfolio from "@/components/Portfolio";
import { compose } from "@/lib/order";
import { getData, getFreshData } from "@/lib/store";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type Params = { params: Promise<{ slug: string }> };

// Rendered per request (data itself is cached), so a link works the moment it is saved and
// a keyword that once did not exist is never stuck as "not found".
export const dynamic = "force-dynamic";

async function findView(slug: string) {
  const key = slug.toLowerCase();
  let data = await getData();
  let view = data.views.find((v) => v.slug === key);
  if (!view && /^[a-z0-9-]{1,60}$/.test(key)) {
    // Not in the cached copy: check the stored file before saying "not found".
    data = await getFreshData();
    view = data.views.find((v) => v.slug === key);
  }
  return { data, view };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { data, view } = await findView(slug);
  if (!view) return {};
  return {
    title: { absolute: `${[data.profile.name, data.profile.role].filter(Boolean).join(", ")} | ${view.label}` },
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
      composed={compose(data, view)}
      viewLabel={view.label}
      viewNote={view.note}
    />
  );
}
