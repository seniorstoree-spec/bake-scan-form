import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Any OpenAI-compatible API that supports the Responses endpoint works here.
// Defaults to OpenAI; override OPENAI_BASE_URL to use another provider.
const DEFAULT_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_MODEL = "gpt-4o-mini";

const SYSTEM = `أنت خبير مراقبة جودة في مصنع مخبوزات وأغذية. ستتلقى ملخص سجلات الانحراف (قراءات أوزان خارج المدى المسموح) لصنف معين خلال فترة زمنية.
حلّل الأنماط المتكررة: أرقام القراءات الأكثر انحرافاً، الساعات، الورديات، المهندسين، اتجاه الانحراف (أعلى/أقل من المدى).
اكتب بالعربية وبشكل مختصر ومنظم بعناوين Markdown:
## ملخص سريع
## الأنماط المتكررة
## الأسباب المحتملة (مرتبة حسب الترجيح)
## خطوات المتابعة العملية (نقاط قابلة للتنفيذ مع المسؤول المقترح)
لا تخترع بيانات غير موجودة. اجعل الرد أقل من 400 كلمة.`;

const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", ...extra },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return json({ error: "غير مصرح" }, 401);
    }

    const body = await req.json();
    const summary = JSON.stringify(body?.summary ?? {}).slice(0, 60000);

    const apiKey = (Deno.env.get("OPENAI_API_KEY") ?? "").trim();
    if (!apiKey) {
      console.error("OPENAI_API_KEY is not set");
      return json(
        { error: "خدمة التحليل غير مضبوطة على السيرفر: مفتاح OPENAI_API_KEY غير موجود" },
        503,
      );
    }

    const baseUrl = (Deno.env.get("OPENAI_BASE_URL") ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    const model = (Deno.env.get("OPENAI_MODEL") ?? "").trim() || DEFAULT_MODEL;

    const response = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      signal: req.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        instructions: SYSTEM,
        input: `بيانات الانحرافات:\n${summary}`,
        stream: true,
        store: false,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      let message = "تعذر إجراء التحليل";
      try {
        const parsed = JSON.parse(text);
        message = parsed?.error?.message || parsed?.message || message;
      } catch { /* keep default */ }
      if (response.status === 401 || response.status === 403) {
        message = "مفتاح خدمة التحليل غير صالح أو منتهي على السيرفر";
      }
      if (response.status === 429) message = "تم تجاوز حد الطلبات، حاول بعد قليل";
      console.error("AI provider error", response.status, text.slice(0, 500));
      return json({ error: message }, response.status);
    }

    return new Response(response.body, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    if (req.signal.aborted) return new Response(null, { status: 499, headers: corsHeaders });
    console.error(error);
    return json({ error: error instanceof Error ? error.message : "خطأ" }, 500);
  }
});
