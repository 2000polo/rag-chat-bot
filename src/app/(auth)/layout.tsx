
export default function AuthLayout({
    children,
  }: Readonly<{
    children: React.ReactNode;
  }>) {
    return (
      <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#09090b] px-5 py-12 text-white">
        {/* Background decoration */}
        <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
  
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-indigo-600/10 blur-[120px]" />
  
        <div className="relative z-10 w-full max-w-md">
          {children}
        </div>
      </main>
    );
  }
  