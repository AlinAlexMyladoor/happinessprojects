import { requirePermission } from "@/server/auth/session";
import { db } from "@/server/db";
import { OpForm, fieldCls } from "@/components/admin/op-form";
import { currentContactDetails } from "@/lib/content/contact-details";
import { settingsAction } from "../content-actions";

export const metadata = { title: "Website Settings", robots: { index: false } };

export default async function SiteContentAdminPage() {
  await requirePermission("settings.write");

  const row = await db().businessSettings.findUnique({ where: { id: "main" } });
  const settings = row && { ...row, ...currentContactDetails(row) };

  return (
    <div className="max-w-5xl space-y-10">
      <div>
        <h1 className="font-display text-4xl text-navy">Website Settings</h1>
        <p className="text-sm text-navy/60">Manage contact details and social links.</p>
      </div>

      {/* Contact & Business Settings */}
      {settings && (
        <section className="rounded-2xl border border-navy/10 bg-white p-5">
          <h2 className="font-display text-2xl">Contact Information &amp; Social Links</h2>
          <OpForm action={settingsAction} submit="Save contact settings" className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold">
              Company Name
              <input name="name" defaultValue={settings.name} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Tagline
              <input name="tagline" defaultValue={settings.tagline} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Email
              <input name="email" type="email" defaultValue={settings.email} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Phone Display
              <input name="phoneDisplay" defaultValue={settings.phoneDisplay} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Phone E.164
              <input name="phoneE164" defaultValue={settings.phoneE164} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              WhatsApp Number (digits/E.164)
              <input name="whatsappE164" defaultValue={settings.whatsappE164} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              City
              <input name="city" defaultValue={settings.city} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Region / State
              <input name="region" defaultValue={settings.region} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Country
              <input name="country" defaultValue={settings.country} required className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold sm:col-span-3">
              Street Address (leave blank until ready)
              <input name="streetAddress" defaultValue={settings.streetAddress ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Instagram URL
              <input name="instagramUrl" defaultValue={settings.instagramUrl ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              Facebook URL
              <input name="facebookUrl" defaultValue={settings.facebookUrl ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
            <label className="text-xs font-semibold">
              YouTube URL
              <input name="youtubeUrl" defaultValue={settings.youtubeUrl ?? ""} className={`${fieldCls} mt-1 font-normal`} />
            </label>
          </OpForm>
        </section>
      )}
    </div>
  );
}
