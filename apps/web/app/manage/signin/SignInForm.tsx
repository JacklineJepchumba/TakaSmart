"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { staffSignInAction, type StaffSignInState } from "./actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="h-11 w-full rounded-xl bg-brand-700 text-sm font-semibold text-white disabled:opacity-60">
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export function StaffSignInForm() {
  const [state, action] = useActionState<StaffSignInState, FormData>(staffSignInAction, {});
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="email" className="text-sm font-semibold">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email}
          className="mt-1 h-11 w-full rounded-xl bg-white px-3 text-sm outline-none ring-1 ring-line focus:ring-brand-500" />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-semibold">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required
          className="mt-1 h-11 w-full rounded-xl bg-white px-3 text-sm outline-none ring-1 ring-line focus:ring-brand-500" />
      </div>
      {state.error && <p role="alert" className="text-xs font-medium text-stream-hazardous">{state.error}</p>}
      <Submit />
    </form>
  );
}
