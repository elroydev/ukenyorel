export const metadata = {
  robots: { index: false, follow: false },
};

export default function ThankYouPage() {
  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-5">
      <div className="animate-fade-in-up flex flex-col items-center">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-center">
          Thanks for watching...
        </h1>
        <img
          src="/thumb.gif"
          alt="Thanks for watching"
          className="mt-8 w-1/4 max-w-full rounded-2xl mix-blend-screen"
        />
      </div>
    </main>
  );
}
