import AppNavigation from "@/components/AppNavigation";

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#09090b] text-white md:flex-row">
      <AppNavigation />

      <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden pb-20 md:pb-0">
        {children}
      </main>
    </div>
  );
}