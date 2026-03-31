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

    // Report covers YESTERDAY's data (sent at 8 AM today)
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const reportDate = yesterday.toISOString().slice(0, 10);

    const { data: products } = await supabase.from("products").select("*");
    const { data: stages } = await supabase.from("stages").select("*");
    const { data: productStages } = await supabase.from("product_stages").select("*");

    const stageMap: Record<string, string> = {};
    (stages || []).forEach((s: any) => {
      stageMap[s.id] = s.label;
    });

    const productMap: Record<string, string> = {};
    (products || []).forEach((p: any) => {
      productMap[p.id] = p.name;
    });

    // Build product-stage summary
    const productRows = (products || []).map((p: any) => {
      const ps = (productStages || []).filter((r: any) => r.product_id === p.id);
      const stagesInfo = ps.map((r: any) => 
        `${stageMap[r.stage_id] || "غير معروف"}: ${r.min_weight} - ${r.max_weight} جم`
      ).join("<br>");
      return `<tr>
        <td style="padding:8px;border:1px solid #e5e7eb;">${p.name}</td>
        <td style="padding:8px;border:1px solid #e5e7eb;">${stagesInfo || "لا توجد مراحل"}</td>
      </tr>`;
    }).join("");

    const htmlBody = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px; direction: rtl; }
    .container { max-width: 700px; margin: 0 auto; background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
    h1 { color: #1a1a1a; font-size: 20px; text-align: center; border-bottom: 2px solid #f59e0b; padding-bottom: 12px; }
    .badge { display: inline-block; background: #fef3c7; color: #92400e; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
    .section { background: #f9fafb; border-radius: 8px; padding: 16px; margin: 16px 0; border: 1px solid #e5e7eb; }
    .section h3 { color: #374151; margin: 0 0 12px; font-size: 15px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { background: #f59e0b; color: white; padding: 10px 8px; text-align: right; }
    td { padding: 8px; border: 1px solid #e5e7eb; }
    .shift-box { display: inline-block; padding: 12px 20px; border-radius: 8px; text-align: center; margin: 4px; min-width: 120px; }
    .shift-morning { background: #fef3c7; border: 1px solid #f59e0b; }
    .shift-evening { background: #dbeafe; border: 1px solid #3b82f6; }
    .info { font-size: 13px; color: #555; line-height: 1.8; }
    .footer { text-align: center; font-size: 11px; color: #999; margin-top: 24px; padding-top: 16px; border-top: 1px solid #eee; }
    .note { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 12px; margin-top: 16px; font-size: 12px; color: #1e40af; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 تقرير جودة الإنتاج اليومي</h1>
    <p class="info" style="text-align:center;">
      <span class="badge">تاريخ التقرير: ${reportDate}</span>
      &nbsp;&nbsp;
      <span class="badge">وقت الإرسال: 8:00 صباحاً</span>
    </p>
    
    <div class="section">
      <h3>📋 ملخص الشيفتات</h3>
      <div style="text-align:center;">
        <div class="shift-box shift-morning">
          <div style="font-size:12px;color:#92400e;">الشيفت الصباحي</div>
          <div style="font-size:18px;font-weight:bold;color:#92400e;">☀️</div>
        </div>
        <div class="shift-box shift-evening">
          <div style="font-size:12px;color:#1e40af;">الشيفت المسائي</div>
          <div style="font-size:18px;font-weight:bold;color:#1e40af;">🌙</div>
        </div>
      </div>
      <p class="info" style="margin-top:12px;">
        💡 لعرض بيانات تفصيلية لكل شيفت (عدد السجلات، نسبة الخطأ، المقارنة)، 
        يجب نقل سجلات الجودة من التخزين المحلي إلى قاعدة البيانات.
      </p>
    </div>

    <div class="section">
      <h3>🏭 الأصناف والمراحل المسجلة</h3>
      <table>
        <thead>
          <tr>
            <th>الصنف</th>
            <th>المراحل (الحد الأدنى - الأقصى)</th>
          </tr>
        </thead>
        <tbody>
          ${productRows || "<tr><td colspan='2' style='text-align:center;padding:16px;'>لا توجد أصناف</td></tr>"}
        </tbody>
      </table>
    </div>

    <div class="note">
      📌 هذا التقرير يُرسل تلقائياً يومياً الساعة 8:00 صباحاً ويغطي بيانات اليوم السابق (${reportDate}).
    </div>

    <div class="footer">
      نظام جودة الإنتاج – تقرير تلقائي<br>
      © ${new Date().getFullYear()}
    </div>
  </div>
</body>
</html>`;

    console.log(`Daily report generated for ${reportDate} (yesterday)`);
    console.log(`Recipients: ${RECIPIENTS.join(", ")}`);

    return new Response(
      JSON.stringify({
        success: true,
        reportDate,
        recipients: RECIPIENTS,
        productsCount: products?.length ?? 0,
        stagesCount: stages?.length ?? 0,
        message: "تم إنشاء التقرير اليومي - يغطي بيانات اليوم السابق",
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
