import { createClient } from "npm:@supabase/supabase-js@2";
import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  getLovableAiGatewayResponseHeaders,
} from "./run-id.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-lovable-aig-run-id",
};

const MODEL = "openai/gpt-6-astra";

const SYSTEM = `أنت خبير مراقبة جودة في مصنع مخبوزات وأغذية. ستتلقى ملخص سجلات الانحراف (قراءات أوزان خارج المدى المسموح) لصنف معين خلال فترة زمنية.
حلّل الأنماط المتكررة: أرقام القراءات الأكثر انحرافاً، الساعات، الورديات، المهندسين، اتجاه الانحراف (أعلى/أقل من المدى).
اكتب بالعربية وبشكل مختصر ومنظم بعناوين Markdown:
## ملخص سريع
## الأنماط المتكررة
## الأسباب المحتملة (مرتبة حسب الترجيح)
## خطوات المتابعة العملية (نقاط قابلة للتنفيذ مع المسؤول المقترح)
لا تخترع بيانات غير موجودة. اجعل الرد أقل من 400 كلمة.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "غير مصرح" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const summary = JSON.stringify(body?.summary ?? {}).slice(0, 60000);

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

    const gateway = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(req));
    const response = await gateway.fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      signal: req.signal,
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: MODEL,
        instructions: SYSTEM,
        input: `بيانات الانحرافات:\n${summary}`,
        stream: true,
        store: false,
        reasoning: { effort: "low", summary: "auto" },
        include: ["reasoning.encrypted_content"],
      }),
    });

    const headers = getLovableAiGatewayResponseHeaders(response.headers, corsHeaders);
    if (!response.ok) {
      const text = await response.text();
      let message = "تعذر إجراء التحليل";
      try {
        message = JSON.parse(text)?.error?.message || JSON.parse(text)?.message || message;
      } catch { /* ignore */ }
      if (response.status === 429) message = "تم تجاوز حد الطلبات، حاول بعد قليل";
      if (response.status === 402) message = message || "رصيد الذكاء الاصطناعي غير كافٍ";
      headers.set("Content-Type", "application/json");
      return new Response(JSON.stringify({ error: message }), { status: response.status, headers });
    }
    headers.set("Content-Type", "text/event-stream");
    return new Response(response.body, { status: 200, headers });
  } catch (error) {
    if (req.signal.aborted) return new Response(null, { status: 499, headers: corsHeaders });
    console.error(error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "خطأ" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
