"use client";

import { useActionState } from "react";
import { adminSignIn, type AdminLoginState } from "./actions";

export function AdminLogin({ configured }: { configured: boolean }) {
  const [state, action, pending] = useActionState<AdminLoginState, FormData>(adminSignIn, {});

  return (
    <div className="mx-auto max-w-md pt-6">
      <h1 className="text-center text-4xl sm:text-5xl">Admin Dashboard</h1>
      <p className="mb-6 mt-3 text-center text-mist">
        {configured
          ? "Enter your admin key to view all wish boxes, wishes, cards, and media."
          : "Set ADMIN_KEY (at least 6 characters) in .env.local or your host environment variables, then reload this page."}
      </p>
      <form action={action} className="panel space-y-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold text-mist">Admin key</span>
          <input
            type="password"
            name="key"
            className="field"
            autoComplete="current-password"
            placeholder="Enter ADMIN_KEY"
            disabled={!configured || pending}
            required
          />
        </label>
        {state.error && (
          <p className="text-sm font-semibold text-gold" role="alert">
            {state.error}
          </p>
        )}
        <button type="submit" className="btn w-full" disabled={!configured || pending}>
          {pending ? "Checking…" : "Open dashboard"}
        </button>
      </form>
    </div>
  );
}
