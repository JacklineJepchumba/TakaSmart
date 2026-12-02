"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, MessageSquareText, Phone } from "lucide-react";
import { signInAction, startCollectorDemoAction, startDemoAction, type SignInState } from "./actions";

function Submit({
  children,
  intent,
  variant = "solid",
}: {
  children: React.ReactNode;
  intent?: string;
  variant?: "solid" | "outline" | "link";
}) {
  const { pending } = useFormStatus();
  const styles = {
    solid: "h-12 w-full rounded-2xl bg-brand-700 text-white",
    outline: "h-12 w-full rounded-2xl bg-white text-brand-700 ring-1 ring-brand-200",
    link: "text-xs text-accent-600",
  }[variant];
  return (
    <button
      type="submit"
      name={intent ? "intent" : undefined}
      value={intent}
      disabled={pending}
      formNoValidate={variant === "link"}
      className={`flex items-center justify-center gap-2 text-sm font-semibold transition disabled:opacity-60 ${styles}`}
    >
      {pending && variant !== "link" ? "Please wait…" : children}
    </button>
  );
}

export function SignInForm({ collectorDemo }: { collectorDemo: boolean }) {
  const [state, action] = useActionState<SignInState, FormData>(signInAction, { step: "phone" });

  return (
    <div className="space-y-4">
      {state.step === "phone" ? (
        <form action={action} className="space-y-3">
          <label htmlFor="phone" className="text-sm font-semibold">
            Phone number
          </label>
          <div className="flex h-12 items-center gap-2 rounded-2xl bg-white px-4 ring-1 ring-line focus-within:ring-brand-500">
            <Phone className="size-4 text-muted" />
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              defaultValue={state.phone}
              placeholder="0712 345 678"
              className="h-full flex-1 bg-transparent text-sm outline-none"
            />
          </div>
          {state.error && <p role="alert" className="text-xs font-medium text-stream-hazardous">{state.error}</p>}
          <Submit intent="send">
            Send code <ArrowRight className="size-4" />
          </Submit>
        </form>
      ) : (
        <form action={action} className="space-y-3">
          {state.simulatedCode && (
            <div className="flex gap-3 rounded-2xl bg-accent-100 p-3">
              <MessageSquareText className="mt-0.5 size-5 shrink-0 text-accent-600" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-600">Simulated SMS</p>
                <p className="text-sm">
                  Your TakaSmart code is <span className="font-bold tracking-widest">{state.simulatedCode}</span>
                </p>
              </div>
            </div>
          )}
          <label htmlFor="code" className="block text-sm font-semibold">
            Enter the 6-digit code sent to {state.phone}
          </label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            autoFocus
            placeholder="••••••"
            className="h-12 w-full rounded-2xl bg-white px-4 text-center text-lg font-bold tracking-[0.5em] outline-none ring-1 ring-line focus:ring-brand-500"
          />
          {state.error && <p role="alert" className="text-xs font-medium text-stream-hazardous">{state.error}</p>}
          {state.notice && !state.error && <p className="text-xs font-medium text-brand-600">{state.notice}</p>}
          <Submit intent="verify">Verify and sign in</Submit>
          <div className="flex justify-between">
            <Submit intent="change" variant="link">
              Change number
            </Submit>
            <Submit intent="resend" variant="link">
              Send a new code
            </Submit>
          </div>
        </form>
      )}

      <div className="flex items-center gap-3 py-1 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <form action={startDemoAction}>
        <Submit variant="outline">Explore the demo</Submit>
      </form>
      <p className="text-center text-xs text-muted">See Wanjiru&apos;s household in Demo Estate. No sign-in needed.</p>
      <p className="text-center text-xs text-muted">
        Estate manager? <a href="/manage/signin" className="font-semibold text-brand-700 underline underline-offset-2">Staff sign-in</a>
      </p>
      {collectorDemo && (
        <form action={startCollectorDemoAction} className="text-center">
          <button type="submit" className="text-xs font-semibold text-accent-600 underline underline-offset-2">
            Are you a collector? Try the collector demo
          </button>
        </form>
      )}
    </div>
  );
}
