import Link from "next/link";
import { getSettings } from "@/lib/settings";

export async function Footer() {
  const settings = await getSettings();

  return (
    <footer className="mt-16 border-t border-line bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>{settings.footerText || `${settings.siteName} — ${settings.tagline}`}</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {settings.contactEmail ? (
            <a href={`mailto:${settings.contactEmail}`} className="hover:text-gold-dark">
              {settings.contactEmail}
            </a>
          ) : null}
          <Link href="/catalog" className="hover:text-gold-dark">
            Catalogue
          </Link>
          <Link href="/current-affairs" className="hover:text-gold-dark">
            Current affairs
          </Link>
          <Link href="/resources" className="hover:text-gold-dark">
            Resources
          </Link>
          <Link href="/blog" className="hover:text-gold-dark">
            Blog
          </Link>
        </div>
      </div>
    </footer>
  );
}
