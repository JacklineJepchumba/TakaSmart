import { describe, it, expect, vi } from "vitest";
import { TEMPLATES, render } from "./templates";
import { africasTalkingSms, getChannel, simulator } from "./channel";

describe("templates", () => {
  it("has English and Swahili for every template, with the same placeholders", () => {
    for (const [key, t] of Object.entries(TEMPLATES)) {
      const ph = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
      expect(t.sw.length, key).toBeGreaterThan(0);
      expect(ph(t.sw), key).toBe(ph(t.en));
    }
  });
  it("fills placeholders and leaves unknown ones visible", () => {
    expect(render("reminder_evening", "en", { time: "07:00" })).toContain("tomorrow at 07:00");
    expect(render("reminder_evening", "sw", { time: "07:00" })).toContain("kesho saa 07:00");
    expect(render("credit_earned", "en", { amount: "185.00" })).toContain("KES {balance}");
  });
});

describe("channels", () => {
  it("uses the simulator unless live mode has credentials", () => {
    expect(getChannel({})).toBe(simulator);
    expect(getChannel({ CHANNEL_MODE: "live" })).toBe(simulator);
    expect(getChannel({ CHANNEL_MODE: "live", SMS_API_KEY: "k", SMS_USERNAME: "u" }).name).toBe("sms");
  });
  it("sends SMS through Africa's Talking and reads the result", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ SMSMessageData: { Recipients: [{ status: "Success", messageId: "ATX1" }] } }), { status: 201 }),
    );
    const ch = africasTalkingSms({ username: "sandbox", apiKey: "key", senderId: "TAKA", fetch });
    expect(await ch.send("+254700000012", "hi")).toEqual({ status: "sent", providerId: "ATX1" });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.sandbox.africastalking.com/version1/messaging");
    expect(init.headers.apiKey).toBe("key");
    expect(String(init.body)).toContain("to=%2B254700000012");
    expect(String(init.body)).toContain("from=TAKA");
  });
  it("reports failures instead of throwing", async () => {
    const fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ SMSMessageData: { Recipients: [{ status: "InvalidPhoneNumber" }] } }), { status: 201 }),
    );
    expect(await africasTalkingSms({ username: "u", apiKey: "k", fetch }).send("x", "y")).toEqual({
      status: "failed",
      error: "InvalidPhoneNumber",
    });
    const down = vi.fn().mockRejectedValue(new Error("offline"));
    expect((await africasTalkingSms({ username: "u", apiKey: "k", fetch: down }).send("x", "y")).status).toBe("failed");
  });
});
