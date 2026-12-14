"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/", "Support"],
  ["/playlists", "Curation"],
  ["/showbuilder", "Showbuilder"],
  ["/player", "Player"],
  ["/roulette", "Roulette"],
] as const;

export function MusicWorkspaceNav() {
  const pathname = usePathname();

  return (
    <>
      <nav className="music-desktop-nav">
        {links.map(([href, label]) => <Link href={href} className={pathname === href ? "active" : ""} key={href}>{label}</Link>)}
      </nav>
      <details className="music-mobile-nav">
        <summary aria-label="Open navigation"><span className="music-mobile-nav-icon"><i /><i /><i /></span><span>Menu</span></summary>
        <nav>
          {links.map(([href, label]) => <Link href={href} className={pathname === href ? "active" : ""} key={href}>{label}</Link>)}
        </nav>
      </details>
    </>
  );
}
