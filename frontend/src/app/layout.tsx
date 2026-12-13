import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import Link from 'next/link';
import { NavLinks } from '@/components/nav-links';
import { canOperate, getSession } from '@/lib/session';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-sans-family',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Apex Terminal', template: '%s · Apex Terminal' },
  description: 'Reservas de slots, salas VIP e serviços de solo do terminal de aviação executiva.',
};

const roleLabel = { ADMIN: 'Administrador', AGENT: 'Agente', VIEWER: 'Visualizador' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  return (
    <html lang="pt-BR" className={plusJakarta.variable}>
      <body className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-hairline bg-surface/95 backdrop-blur-sm">
          <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between px-6">
            <Link
              href={session ? '/reservations' : '/login'}
              className="group flex items-center gap-2.5 text-ink"
            >
              <span className="text-[15px] font-light tracking-[0.04em]">Terminal</span>
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full border border-obsidian text-[9px] font-semibold uppercase tracking-[0.12em] transition-colors group-hover:bg-obsidian group-hover:text-white"
                aria-hidden="true"
              >
                apex
              </span>
            </Link>

            {session && <NavLinks canCreate={canOperate(session)} />}

            {session ? (
              <div className="flex items-center gap-4 sm:gap-5">
                <span className="hidden text-[11px] font-medium uppercase tracking-[0.14em] text-subtle md:inline">
                  {roleLabel[session.role]}
                </span>
                <form action="/logout" method="post">
                  <button
                    type="submit"
                    className="text-[13px] text-muted transition-colors hover:text-ink"
                  >
                    Sair
                  </button>
                </form>
                {canOperate(session) && (
                  <Link href="/reservations/new" className="btn-primary py-2 text-[12px]">
                    <span>Reservar</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            ) : (
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-subtle">
                Aviação Executiva
              </span>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10 sm:py-12">{children}</main>

        <footer className="mt-12 border-t border-white/10 bg-obsidian text-[#a9a096]">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 py-8 text-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-white">
              <span className="text-sm font-light tracking-[0.04em]">Terminal</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/70 text-[8px] font-semibold uppercase tracking-[0.12em]">
                apex
              </span>
            </div>
            <p className="tracking-[0.04em]">
              Operação privada de embarque, salas VIP e serviços de solo.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
