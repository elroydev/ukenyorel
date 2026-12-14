export const metadata = {
  robots: { index: false, follow: false },
};

export default function OBSLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="obs-overlay">
      <style dangerouslySetInnerHTML={{ __html: `
        html, body { background: transparent !important; }
        body::before { display: none !important; }
      `}} />
      {children}
    </div>
  );
}
