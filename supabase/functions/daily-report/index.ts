import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const RECIPIENTS = [
  "mahmoud.atia@elabdfoods.com",
  "mahmoud.sayed@elabdfoods.com",
];

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get today's date
    const today = new Date().toISOString().slice(0, 10);

    // Note: QC records are currently in localStorage on client side
    // This function generates a summary based on available data
    // For now, we'll query products and provide a template
    const { data: products } = await supabase.from("products").select("*");
    const { data: stages } = await supabase.from("stages").select("*");

    const stageMap: Record<string, string> = {};
    (stages || []).forEach((s: any) => {
      stageMap[s.name] = s.label;
    });

    const productList = (products || [])
      .map((p: any) => `<li>${p.name}</li>`)
      .join("");

    const htmlBody = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px; direction: rtl; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; padding: 24px; }
    h1 { color: #1a1a1a; font-size: 20px; text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 12px; }
    .summary { background: #fef3c7; border-radius: 8px; padding: 16px; margin: 16px 0; }
    .summary h3 { color: #92400e; margin: 0 0 8px; font-size: 14px; }
    .info { font-size: 13px; color: #555; line-height: 1.8; }
    .footer { text-align: center; font-size: 11px; color: #999; margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; }
    ul { padding-right: 20px; }
    li { font-size: 13px; margin-bottom: 4px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 تقرير جودة الإنتاج اليومي</h1>
    <p class="info">التاريخ: <strong>${today}</strong></p>
    
    <div class="summary">
      <h3>الأصناف المسجلة في النظام</h3>
      <ul>${productList || "<li>لا توجد أصناف</li>"}</ul>
    </div>

    <div class="summary">
      <h3>المراحل المتاحة</h3>
      <ul>${(stages || []).map((s: any) => `<li>${s.label} (${s.name})</li>`).join("")}</ul>
    </div>

    <p class="info">
      💡 ملاحظة: لتفعيل التقرير اليومي الكامل بالبيانات التفصيلية (عدد السجلات، نسبة الخطأ، مقارنة الشيفتات)، 
      يجب نقل سجلات الجودة من التخزين المحلي إلى قاعدة البيانات المركزية.
    </p>

    <div class="footer">
      نظام جودة الإنتاج – تقرير تلقائي<br>
      © ${new Date().getFullYear()}
    </div>
  </div>
</body>
</html>`;

    // Send email using Resend-compatible API or log for now
    // For demonstration, we'll return the HTML and recipients
    console.log(`Daily report generated for ${today}`);
    console.log(`Recipients: ${RECIPIENTS.join(", ")}`);

    return new Response(
      JSON.stringify({
        success: true,
        date: today,
        recipients: RECIPIENTS,
        productsCount: products?.length ?? 0,
        message: "تم إنشاء التقرير اليومي",
        html: htmlBody,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error generating daily report:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
