import type { Locale } from "@/i18n.config";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;

  return <p>{locale}</p>;
}
