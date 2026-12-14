import Link from "next/link";

const links = [
  ["/stream-start", "Stream Start"],
  ["/stream-duration", "Duration"],
  ["/song-request", "Song Request"],
  ["/now-playing", "Player"],
] as const;

export function PublicNav() {
  return (
    <>
      <nav className="public-desktop-nav">
        {links.map(([href, label]) => <Link href={href} key={href}>{label}</Link>)}
        <span>Support</span>
      </nav>
      <details className="public-mobile-nav">
        <summary aria-label="Open navigation"><span className="music-mobile-nav-icon"><i /><i /><i /></span><span>Menu</span></summary>
        <nav>
          {links.map(([href, label]) => <Link href={href} key={href}>{label}</Link>)}
          <span>Support</span>
        </nav>
      </details>
    </>
  );
}
