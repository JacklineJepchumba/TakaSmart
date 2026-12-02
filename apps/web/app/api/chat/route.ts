import Anthropic from "@anthropic-ai/sdk";
import {
  bestSortMatch,
  replyLang,
  isAllowedHref,
  simulate,
  systemPrompt,
  type AssistantContext,
  type ChatMessage,
  type ChatReply,
  type NavAction,
} from "@/lib/assistant";
import { getRules } from "@/lib/rules";
import { getLang } from "@/lib/lang";
import { logSortQuery } from "@/lib/sort-queries";
import { getResidentData } from "@/lib/data";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";

const MAX_TURNS = 12;
const MAX_CHARS = 1_000;

function clean(body: unknown): ChatMessage[] | null {
  if (!body || typeof body !== "object" || !Array.isArray((body as { messages?: unknown }).messages)) return null;
  const msgs = (body as { messages: unknown[] }).messages
    .filter(
      (m): m is ChatMessage =>
        !!m &&
        typeof m === "object" &&
        ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") &&
        typeof (m as ChatMessage).content === "string",
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_TURNS);
  // The API needs the conversation to start with a user turn.
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs.length ? msgs : null;
}

async function askClaude(messages: ChatMessage[], data: AssistantContext, apiKey: string, image?: string): Promise<ChatReply> {
  const client = new Anthropic({ apiKey });
  const res = await client.messages.create({
    model: process.env.LLM_MODEL || "claude-haiku-5-5",
    max_tokens: 400,
    system: systemPrompt(data) + (image ? PHOTO_NOTE : ""),
    messages: image ? withImage(messages, image) : messages,
    tools: [
      {
        name: "show_link",
        description: "Show the resident a button that opens a screen in the TakaSmart app.",
        input_schema: {
          type: "object",
          properties: {
            href: { type: "string", description: "App path, e.g. /pickups or /guide#green" },
            label: { type: "string", description: "Short button text, 2 to 4 words" },
          },
          required: ["href", "label"],
        },
      },
    ],
  });

  let reply = "";
  const actions: NavAction[] = [];
  for (const block of res.content) {
    if (block.type === "text") reply += block.text;
    if (block.type === "tool_use" && block.name === "show_link") {
      const { href, label } = block.input as Partial<NavAction>;
      if (typeof href === "string" && typeof label === "string" && isAllowedHref(href) && actions.length < 2) {
        actions.push({ href, label: label.slice(0, 40) });
      }
    }
  }
  if (!reply.trim()) reply = actions.length ? "This screen should help:" : "Sorry, I didn't catch that. Could you rephrase?";
  return { reply: reply.trim(), actions, source: "llm" };
}

const PHOTO_NOTE = `

PHOTOS: the last message has a photo of an item. This is a best-effort guess: start with "From the photo, this looks like …", then give the liner from the rules. If you can't tell what it is, or it matches no rule, say so and ask them to type the item's name. Never guess a hazardous item is safe.`;

/** Attaches the photo to the last user message (Claude vision). */
function withImage(messages: ChatMessage[], image: string) {
  const data = image.replace(/^data:image\/jpeg;base64,/, "");
  return messages.map((m, i) =>
    i === messages.length - 1
      ? {
          role: m.role,
          content: [
            { type: "image" as const, source: { type: "base64" as const, media_type: "image/jpeg" as const, data } },
            { type: "text" as const, text: m.content },
          ],
        }
      : m,
  );
}

/** Only small JPEGs from the app's own resizer. */
function readImage(body: unknown): string | undefined {
  const image = (body as { image?: unknown })?.image;
  if (typeof image !== "string" || !image) return undefined;
  if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > 1_500_000) return "invalid";
  return image;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const messages = clean(body);
  if (!messages) return Response.json({ error: "Send at least one user message" }, { status: 400 });

  const session = await getSession();
  if (!session) return Response.json({ error: "Sign in or open the demo first" }, { status: 401 });
  if (session.role !== "resident") return Response.json({ error: "Ask Taka is for residents" }, { status: 403 });
  const [resident, rules, lang] = await Promise.all([getResidentData(), getRules(), getLang()]);
  const data: AssistantContext = { ...resident, rules, lang };
  const question = messages[messages.length - 1]?.content ?? "";
  const image = readImage(body);
  if (image === "invalid") return Response.json({ error: "That photo couldn't be read" }, { status: 400 });

  let answer: ChatReply;
  const apiKey = process.env.LLM_API_KEY;
  // F3: without a working AI connection, ask for the item's name instead of guessing from a photo.
  const photoFallback = (): ChatReply => ({
    reply:
      replyLang(question, lang) === "sw"
        ? "Siwezi kuangalia picha sasa hivi. Tafadhali andika jina la kitu, kwa mfano \"maganda ya mayai\"."
        : "I can't look at photos right now. Please type the item's name, like \"eggshells\".",
    actions: [],
    source: "simulator",
  });
  if (image && !apiKey) return Response.json(photoFallback());
  if (!apiKey) answer = simulate(messages, data);
  else {
    try {
      answer = await askClaude(messages, data, apiKey, image);
    } catch (err) {
      // Never leave the resident without an answer: fall back to the simulator.
      console.error("[assistant] LLM call failed, using simulator:", err instanceof Error ? err.message : err);
      answer = image ? photoFallback() : simulate(messages, data);
    }
  }
  // Log sorting questions so unclear ones reach the manager's review queue (F15).
  if (!image) await logSortQuery(session, question, bestSortMatch(question, rules), answer.source).catch(() => {});
  return Response.json(answer);
}
