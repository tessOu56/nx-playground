import { WebApplicationJsonLd, WebsiteJsonLd } from './JsonLd';

export function SeoProvider({ locale }: { locale?: string }) {
  return (
    <>
      <WebsiteJsonLd locale={locale} />
      <WebApplicationJsonLd locale={locale} />
    </>
  );
}
