import Portfolio from "@/components/Portfolio";
import { compose } from "@/lib/order";
import { getData } from "@/lib/store";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getData();
  return { title: { absolute: [profile.name, profile.role].filter(Boolean).join(", ") }, description: profile.intro };
}

export default async function Home() {
  const data = await getData();
  return <Portfolio profile={data.profile} composed={compose(data)} />;
}
