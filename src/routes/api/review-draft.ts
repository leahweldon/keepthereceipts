import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { AI_DAILY_LIMIT, buildPrompt, draftRequest } from "@/lib/review-draft";

const json = (status: number, body: unknown) => Response.json(body, { status });

export const Route = createFileRoute("/api/review-draft")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) return json(500, { code: "config" });
        const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
        if (token.split(".").length !== 3) return json(401, { code: "auth" });

        const supabase = createClient<Database>(url, key, {
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
        });
        const { data: u, error: ue } = await supabase.auth.getUser(token);
        if (ue || !u.user) return json(401, { code: "auth" });
        const uid = u.user.id;

        let body: unknown;
        try { body = await request.json(); } catch { return json(400, { code: "bad_request" }); }
        const parsed = draftRequest.safeParse(body);
        if (!parsed.success) return json(400, { code: "bad_request" });
        const { from, to, format } = parsed.data;

        const { data: rows, error } = await supabase.from("wins")
          .select("date, title, tags, size, impact, who, kind")
          .eq("user_id", uid).in("kind", ["win", "refund"]).gte("date", from).lte("date", to)
          .order("date").limit(200);
        if (error) return json(500, { code: "db" });
        const prompt = buildPrompt(rows ?? [], format, from, to);
        if (prompt.count === 0) return json(400, { code: "empty" });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: n, error: re } = await supabaseAdmin.rpc("use_ai_draft", { _user: uid, _limit: AI_DAILY_LIMIT });
        if (re) return json(500, { code: "db" });
        if (n === -1) return json(429, { code: "daily_limit" });

        const ai = await import("@lovable.dev/ai-gateway");
        let stream;
        try {
          stream = await ai.streamResponse({
            model: "openai/gpt-6-astra",
            instructions: prompt.system,
            input: prompt.user,
          }, { signal: request.signal });
        } catch (e) {
          if (e instanceof ai.RateLimitError) return json(429, { code: "busy" });
          if (e instanceof ai.PaymentRequiredError) return json(402, { code: "credits" });
          console.error("review-draft", e);
          return json(500, { code: "ai" });
        }
        const enc = new TextEncoder();
        const out = new ReadableStream<Uint8Array>({
          async start(c) {
            try {
              for await (const ev of stream) {
                if (ev.type === "response.output_text.delta") c.enqueue(enc.encode(ev.delta));
              }
            } catch (e) {
              console.error("review-draft stream", e);
              c.enqueue(enc.encode("\n\n[The draft was cut off. Try Regenerate.]"));
            }
            c.close();
          },
        });
        return new Response(out, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
      },
    },
  },
});
