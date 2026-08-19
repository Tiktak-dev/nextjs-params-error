import { isLocale, type Locale } from "@/i18n.config";

export const dynamicParams = false;

/**
 * Selon la documentation, un `generateStaticParams` enfant reçoit les params du
 * parent — ici `locale` seul, pas `slug` qu'il est chargé de produire.
 * Le contrat généré type pourtant `ParamMap[Route]` entier, `slug` compris.
 */
export async function generateStaticParams({
  params,
}: {
  params: { locale: string };
}): Promise<{ slug: string }[]> {
  if (!isLocale(params.locale)) {
    throw new Error(`Unknown locale from parent generateStaticParams: ${params.locale}`);
  }
  return [{ slug: `post-${params.locale}` }];
}

export default async function SlugPage({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { slug } = await params;

  return <p>{slug}</p>;
}
