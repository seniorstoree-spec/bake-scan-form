import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DEVELOPER_EMAIL = 'eslam.kamel@elabdfoods.com';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { memberName, requestId } = await req.json();
    if (!memberName) {
      return new Response(JSON.stringify({ error: 'memberName required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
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

    // Try sending email via Resend connector if available
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    const RESEND_KEY = Deno.env.get('RESEND_API_KEY');
    let emailSent = false;
    if (LOVABLE_API_KEY && RESEND_KEY) {
      try {
        const r = await fetch('https://connector-gateway.lovable.dev/resend/emails', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            'X-Connection-Api-Key': RESEND_KEY,
          },
          body: JSON.stringify({
            from: 'QC System <onboarding@resend.dev>',
            to: [DEVELOPER_EMAIL],
            subject: `طلب استعادة كلمة المرور - ${memberName}`,
            html: `<div dir="rtl" style="font-family:Cairo,Arial"><h2>طلب استعادة كلمة مرور جديد</h2><p><strong>المستخدم:</strong> ${memberName}</p><p><strong>الوقت:</strong> ${new Date().toLocaleString('ar-EG')}</p><p>يرجى الدخول إلى التطبيق لإعادة تعيين كلمة المرور.</p></div>`,
          }),
        });
        emailSent = r.ok;
      } catch (e) {
        console.error('Email send failed:', e);
      }
    }

    return new Response(
      JSON.stringify({ success: true, requestId: reqId, emailSent }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
