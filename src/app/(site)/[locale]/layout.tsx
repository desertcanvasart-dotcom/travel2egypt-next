import '../../globals.css';
import '@/styles/tour-chrome.css';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale, getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { fontVariables } from '@/app/fonts';
import { JaFontGate } from '@/components/JaFontGate';
import { routing, type Locale } from '@/i18n/routing';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getNavData } from '@/lib/nav/navData';
import { JsonLd } from '@/components/JsonLd';
import { CookieConsent } from '@/components/CookieConsent';
import { Analytics } from '@/components/Analytics';
import { PageCounter } from '@/components/PageCounter';
import { LeadProvider } from '@/components/leads/LeadProvider';
import { isChatEnabled } from '@/lib/concierge/chatEnabled';
import { MobileLeadBar } from '@/components/MobileLeadBar';
import { ConsentProvider } from '@/lib/consent';
import { CurrencyProvider } from '@/lib/currency-context';
import { SaleProvider } from '@/components/sales/SaleProvider';
import { defaultCurrencyForLocale } from '@/lib/currency';
import { getRates } from '@/lib/fx';
import { client } from '@/sanity/lib/client';
import { sharedFetch } from '@/sanity/lib/sharedFetch';
import { siteSettingsQuery } from '@/sanity/lib/queries';
import {
  buildOrganizationSchema,
  buildFounderPersonSchema,
} from '@/lib/structured-data';

export const metadata: Metadata = {
  title: 'Travel2Egypt',
  description: 'Egypt travel, with judgment. An Egyptian operator since 1993.',
  // Final logo set (owner, 2026-11-15). favicon.ico, icon.svg and
  // apple-icon.png live in src/app (Next writes their tags); the manifest
  // and Android icons live in /public.
  manifest: '/site.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#14243B',
};

// ISR for the whole public site. Pages are statically rendered, then
// regenerated in the background at most once per this window — so Sanity
// content edits appear without a redeploy. (`@sanity/client` is a
// serverExternalPackage, so its reads bypass Next's fetch cache; this
// segment-level revalidate is what drives refresh.) Inherited by every
// page under (site)/[locale]. At 60s, crawler traffic regenerated nearly
// every hit and drove Sanity API overage (Oct 2026); at an hour, crawlers
// still cost ~150k requests a day (Dec 2026). Now once a day, and publishing in
// Sanity refreshes the affected pages at once (/api/revalidate).
export const revalidate = 86400;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const [siteSettings, fx, nav] = await Promise.all([
    sharedFetch<any>(siteSettingsQuery(locale as Locale)),
    getRates(),
    getNavData(locale as Locale),
  ]);
  const orgSchema = buildOrganizationSchema(siteSettings ?? {});
  // Founder Person is emitted as a sibling JSON-LD when configured. Its
  // @id is referenced from the Organization's `founder` property so
  // crawlers join the two entities. Returns null when no founder is
  // configured in siteSettings; we render just the Organization in that
  // case.
  const founderSchema = buildFounderPersonSchema(siteSettings?.founder ?? null);
  const orgGraph = founderSchema ? [orgSchema, founderSchema] : orgSchema;

  // Client components (the cookie consent UI) read translations from this
  // provider — server components resolve them directly, so messages must be
  // passed explicitly for the client tree to have them.
  const messages = await getMessages();
  const tNav = await getTranslations('nav');

  return (
    <html lang={locale} className={fontVariables}>
      <body>
        <JaFontGate active={locale === 'ja'} />
        <a href="#main" className="skip-link">
          {tNav('skipToContent')}
        </a>
        <JsonLd data={orgGraph} />
        <NextIntlClientProvider messages={messages}>
          <ConsentProvider>
            <CurrencyProvider defaultCurrency={defaultCurrencyForLocale(locale)} rates={fx.rates}>
            <SaleProvider locale={locale}>
              <LeadProvider
                locale={locale}
                chatEnabled={isChatEnabled()}
                responseTime={{ short: siteSettings?.responseTimeShort ?? '', full: siteSettings?.responseTimeFull ?? '' }}
              >
                <Header locale={locale as Locale} nav={nav} />
                <main id="main">{children}</main>
                <Footer
                  locale={locale as Locale}
                  nav={nav}
                  responseTimeFull={siteSettings?.responseTimeFull ?? null}
                  accreditations={{
                    ministryLicenceNumber: siteSettings?.ministryLicenceNumber,
                    etaaMember: siteSettings?.etaaMember,
                    iataNumber: siteSettings?.iataNumber,
                  }}
                />
                {/* English-first: the itinerary bar ships with the EN sales nav. */}
                <MobileLeadBar />
                <CookieConsent />
                <Analytics locale={locale} />
                <PageCounter locale={locale} />
              </LeadProvider>
            </SaleProvider>
            </CurrencyProvider>
          </ConsentProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
