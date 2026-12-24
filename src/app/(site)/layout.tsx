import { content } from "@/lib/content";
import { I18nProvider } from "@/lib/i18n/context";
import { SiteStateProvider } from "@/components/providers/site-state";
import { AssistantWidget } from "@/components/layout/assistant-widget";
import { SiteFooter } from "@/components/layout/site-footer";
import { SmartEnquiryDrawer } from "@/components/interactive/smart-enquiry-drawer";
import { WhatsappPreviewModal } from "@/components/interactive/whatsapp-preview-modal";
import { siteUrl } from "@/lib/utils";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, destinations, packages, vehicles, eventCategories] = await Promise.all([
    content.getSettings(),
    content.listDestinations(),
    content.listPackages(),
    content.listVehicles(),
    content.listEventCategories(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["TravelAgency", "LocalBusiness"],
    name: s.name,
    slogan: s.tagline,
    telephone: s.phoneE164,
    email: s.email,
    url: siteUrl(),
    logo: `${siteUrl()}/brand/logo-full-800.png`,
    address: {
      "@type": "PostalAddress",
      addressLocality: s.city,
      addressRegion: s.region,
      addressCountry: "IN",
      ...(s.streetAddress ? { streetAddress: s.streetAddress } : {}),
    },
    geo: { "@type": "GeoCoordinates", latitude: s.geo.lat, longitude: s.geo.lng },
    areaServed: ["Kerala", "India"],
  };

  return (
    <I18nProvider>
      <SiteStateProvider catalog={{ settings: s, destinations, packages, vehicles, eventCategories }}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[95] focus:rounded-full focus:bg-emerald focus:px-4 focus:py-2 focus:text-ivory"
        >
          Skip to content
        </a>
        <main id="main">
          {children}
        </main>
        <SiteFooter settings={s} />

        <AssistantWidget />
        <SmartEnquiryDrawer />
        <WhatsappPreviewModal />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </SiteStateProvider>
    </I18nProvider>
  );
}
