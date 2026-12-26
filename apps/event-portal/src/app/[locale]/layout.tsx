import { Inter } from 'next/font/google';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { EventsSidebar, ToastProvider } from '@/components';
import { PublicSiteHeader } from '@/components/header/PublicSiteHeader';
import { LineAuthNotice } from '@/components/line/LineAuthNotice';
import { SiteFooter } from '@/components/site/SiteFooter';
import { LiffProvider, ErrorBoundary, QueryProvider } from '@/libs';
import { SUPPORTED_LOCALES, getValidLocale } from '@/libs/constants';
import { demoCopy } from '@/libs/i18n/demo-copy';
import { JsonLdScript } from '@/libs/seo/json-ld-script';
import { localeLayoutStructuredData } from '@/libs/seo/json-ld';
import { portalMetadata, siteDescription, siteTitle } from '@/libs/seo/metadata';

const sans = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map(locale => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return portalMetadata({
    locale,
    path: '',
    title: siteTitle(locale),
    description: siteDescription(locale),
  });
}

function htmlLang(locale: string): string {
  return getValidLocale(locale);
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!SUPPORTED_LOCALES.includes(locale as (typeof SUPPORTED_LOCALES)[number])) {
    notFound();
  }

  const messages = await getMessages();
  const copy = demoCopy(locale);
  const showDevSidebar = process.env.NODE_ENV !== 'production';

  return (
    <html
      lang={htmlLang(locale)}
      data-app='nx-event'
      className={sans.variable}
      suppressHydrationWarning
    >
      <head>
        <link rel='icon' href='/icon.svg' type='image/svg+xml' />
        <link rel='apple-touch-icon' href='/apple-icon.svg' />
      </head>
      <body className={`${sans.className} bg-background text-foreground`}>
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone={locale === 'ja' ? 'Asia/Tokyo' : 'Asia/Taipei'}
        >
          <QueryProvider>
            <ErrorBoundary>
              <ToastProvider>
                <LiffProvider>
                  <JsonLdScript
                    id='portal-jsonld'
                    data={localeLayoutStructuredData({
                      locale,
                      description: siteDescription(locale),
                    })}
                  />
                  <a href='#main-content' className='skip-link'>
                    {copy.skipToContent}
                  </a>
                  <PublicSiteHeader locale={locale} />
                  <Suspense fallback={null}>
                    <LineAuthNotice locale={locale} />
                  </Suspense>
                  <main id='main-content' className='min-h-screen bg-background'>
                    {children}
                  </main>
                  <SiteFooter locale={locale} />
                  {showDevSidebar ? <EventsSidebar /> : null}
                </LiffProvider>
              </ToastProvider>
            </ErrorBoundary>
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
