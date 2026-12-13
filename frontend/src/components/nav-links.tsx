'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/reservations', label: 'Reservas' },
  { href: '/reservations/new', label: 'Nova reserva' },
];

/** Client Component: highlights the active header tab based on the current route. */
export function NavLinks({ canCreate }: { canCreate: boolean }) {
  const pathname = usePathname();
  const visible = canCreate ? items : items.filter((item) => item.href !== '/reservations/new');

  return (
    <nav aria-label="Navegação principal" className="hidden h-full items-stretch gap-8 sm:flex">
      {visible.map((item) => {
        const active =
          item.href === '/reservations'
            ? pathname === '/reservations' ||
              (pathname.startsWith('/reservations/') && pathname !== '/reservations/new')
            : pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`relative inline-flex items-center text-[13px] tracking-[0.02em] transition-colors ${
              active ? 'font-medium text-ink' : 'font-normal text-muted hover:text-ink'
            }`}
          >
            {item.label}
            {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-obsidian" />}
          </Link>
        );
      })}
    </nav>
  );
}
