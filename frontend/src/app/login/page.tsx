import type { Metadata } from 'next';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Entrar' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto my-6 max-w-md sm:my-14">
      <div className="surface-card overflow-hidden">
        <div className="bg-obsidian px-8 py-7 text-white sm:px-10">
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-sand">
            Operações do Terminal
          </p>
          <h1 className="mt-2 text-lg font-light uppercase tracking-[0.24em] text-white">
            Acesso Restrito
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#b5aca2]">
            Entre com sua credencial de operador para gerenciar reservas, salas VIP e embarques.
          </p>
        </div>

        <div className="p-8 sm:p-10">
          <LoginForm next={next} />
        </div>
      </div>
    </div>
  );
}
