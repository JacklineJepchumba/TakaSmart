/**
 * One channel interface for every outgoing message (docs: "moving from simulator to live
 * changes configuration, not code").
 *  - CHANNEL_MODE=simulator (default): nothing leaves the system; messages are only logged.
 *  - CHANNEL_MODE=live with SMS_API_KEY + SMS_USERNAME: SMS through Africa's Talking.
 * WhatsApp (Meta Cloud API) needs approved templates first; it will plug in here the same way.
 */
export interface SendResult {
  status: "simulated" | "sent" | "failed";
  providerId?: string;
  error?: string;
}

export interface Channel {
  name: "simulator" | "sms";
  live: boolean;
  send(to: string, body: string): Promise<SendResult>;
}

export const simulator: Channel = {
  name: "simulator",
  live: false,
  async send() {
    return { status: "simulated" };
  },
};

export interface AfricasTalkingConfig {
  username: string; // "sandbox" for the sandbox
  apiKey: string;
  senderId?: string; // approved alphanumeric sender id, e.g. "TAKASMART"
  fetch?: typeof fetch;
}

/** Africa's Talking bulk SMS API (https://developers.africastalking.com/docs/sms/sending). */
export function africasTalkingSms(cfg: AfricasTalkingConfig): Channel {
  const host = cfg.username === "sandbox" ? "https://api.sandbox.africastalking.com" : "https://api.africastalking.com";
  const doFetch = cfg.fetch ?? fetch;
  return {
    name: "sms",
    live: true,
    async send(to, body) {
      const form = new URLSearchParams({ username: cfg.username, to, message: body });
      if (cfg.senderId) form.set("from", cfg.senderId);
      try {
        const res = await doFetch(`${host}/version1/messaging`, {
          method: "POST",
          headers: { apiKey: cfg.apiKey, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
          body: form,
        });
        const json = (await res.json().catch(() => null)) as {
          SMSMessageData?: { Recipients?: { status?: string; messageId?: string }[]; Message?: string };
        } | null;
        const r = json?.SMSMessageData?.Recipients?.[0];
        if (res.ok && r && /success/i.test(r.status ?? "")) return { status: "sent", providerId: r.messageId };
        return { status: "failed", error: r?.status ?? json?.SMSMessageData?.Message ?? `HTTP ${res.status}` };
      } catch (err) {
        return { status: "failed", error: err instanceof Error ? err.message : "Network error" };
      }
    },
  };
}

/** Picks the channel from the environment. Live mode without credentials falls back to the simulator. */
export function getChannel(env: Record<string, string | undefined> = process.env): Channel {
  if (env.CHANNEL_MODE === "live" && env.SMS_API_KEY && env.SMS_USERNAME) {
    return africasTalkingSms({ username: env.SMS_USERNAME, apiKey: env.SMS_API_KEY, senderId: env.SMS_SENDER_ID || undefined });
  }
  return simulator;
}
