'use client';

import { useActionState } from 'react';
import { loginAction, type LoginState } from './actions';

/** Client Component: needs pending state and the error returned by the action. */
export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="next" value={next ?? ''} />

      <label className="block">
        <span className="eyebrow block">E-mail</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="operador@apex.dev"
          defaultValue={state.email}
          className="input mt-1"
        />
      </label>

      <label className="block">
        <span className="eyebrow block">Senha</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="input mt-1"
        />
      </label>

      {state.error && (
        <p role="alert" className="alert-error">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn-primary w-full py-3">
        <span>{pending ? 'Entrando…' : 'Entrar no terminal'}</span>
        {!pending && <span aria-hidden="true">→</span>}
      </button>
    </form>
  );
}
