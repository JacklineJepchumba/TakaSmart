"use client";

import { useActionState } from "react";
import { requestRewardAction } from "./actions";

export function RewardButton({ rewardId, disabled, label, done }: { rewardId: string; disabled: boolean; label: string; done: string }) {
  const [state, action, pending] = useActionState(requestRewardAction, null);
  return (
    <form action={action} className="text-right">
      <input type="hidden" name="rewardId" value={rewardId} />
      <button
        type="submit"
        disabled={disabled || pending || state?.ok === true}
        className="h-10 rounded-xl bg-brand-700 px-4 text-xs font-semibold text-white disabled:bg-line disabled:text-muted"
      >
        {state?.ok ? done : pending ? "…" : label}
      </button>
      {state && !state.ok && <p className="mt-1 max-w-[160px] text-[11px] text-stream-hazardous">{state.error}</p>}
    </form>
  );
}
