import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Recipient of the reset notice. Set NOTIFY_EMAIL to change it.
const DEFAULT_NOTIFY_EMAIL = 'eslam.kamel@elabdfoods.com';
// Must be an address on a domain verified in the Resend account.
const DEFAULT_FROM = 'onboarding@resend.dev';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { memberName, requestId } = await req.json();
    if (!memberName) {
      return json({ error: 'memberName required' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Ensure the request row exists / create if not
    let reqId = requestId;
    if (!reqId) {
      const { data } = await supabase
        .from('password_reset_requests')
        .insert({ member_name: memberName })
        .select('id')
        .single();
      reqId = data?.id;
    }

    const resendKey = (Deno.env.get('RESEND_API_KEY') ?? '').trim();
    if (!resendKey) {
      console.error('RESEND_API_KEY is not set - reset notice not sent');
      return json({
        success: true,
        requestId: reqId,
        emailSent: false,
        error: 'تم تسجيل الطلب، لكن إرسال البريد غير مضبوط على السيرفر: مفتاح RESEND_API_KEY غير موجود',
      }, 200);
    }

    const from = (Deno.env.get('RESEND_FROM') ?? '').trim() || DEFAULT_FROM;
    const to = (Deno.env.get('NOTIFY_EMAIL') ?? '').trim() || DEFAULT_NOTIFY_EMAIL;

    let emailSent = false;
    let emailError: string | undefined;
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: `طلب استعادة كلمة المرور - ${memberName}`,
          html: `<div dir="rtl" style="font-family:Cairo,Arial"><h2>طلب استعادة كلمة مرور جديد</h2><p><strong>المستخدم:</strong> ${memberName}</p><p><strong>الوقت:</strong> ${new Date().toLocaleString('ar-EG')}</p><p>يرجى الدخول إلى التطبيق لإعادة تعيين كلمة المرور.</p></div>`,
        }),
      });
      emailSent = r.ok;
      if (!r.ok) {
        const t = await r.text();
        emailError = `تعذر إرسال البريد (${r.status}): ${t.slice(0, 200)}`;
        console.error('Resend error', r.status, t.slice(0, 500));
      }
    } catch (e) {
      emailError = `تعذر الاتصال بخدمة البريد: ${e instanceof Error ? e.message : String(e)}`;
      console.error('Email send failed:', e);
    }

    return json({
      success: true,
      requestId: reqId,
      emailSent,
      ...(emailError ? { error: emailError } : {}),
    }, 200);
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
