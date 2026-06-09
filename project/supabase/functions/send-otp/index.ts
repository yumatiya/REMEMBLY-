import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { type, method } = await req.json();

    if (!type || !method) {
      return new Response(
        JSON.stringify({ error: "Missing type or method" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Delete any existing unused OTPs for this user and type
    await supabase
      .from("otp_codes")
      .delete()
      .eq("user_id", user.id)
      .eq("type", type)
      .is("used_at", null);

    // Generate new OTP
    const code = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

    const { error: insertError } = await supabase.from("otp_codes").insert({
      user_id: user.id,
      code,
      type,
      method,
      expires_at: expiresAt,
    });

    if (insertError) {
      throw insertError;
    }

    // In production, send via Resend API or SMS provider
    // For now, we return success (the email would be sent by Resend)
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (resendApiKey && method === "email") {
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("email, full_name")
          .eq("id", user.id)
          .single();

        if (profile?.email) {
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: "Remembly <noreply@remembly.app>",
              to: profile.email,
              subject: type === "email_verification"
                ? "Verify your email - Remembly"
                : type === "password_reset"
                ? "Password reset code - Remembly"
                : "Your login code - Remembly",
              html: `
                <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
                  <div style="text-align: center; margin-bottom: 32px;">
                    <h1 style="font-size: 24px; color: #10b981;">Remembly</h1>
                  </div>
                  <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 24px; text-align: center;">
                    <p style="color: #94a3b8; font-size: 14px; margin-bottom: 16px;">Your verification code is:</p>
                    <p style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #10b981; margin: 0;">${code}</p>
                    <p style="color: #64748b; font-size: 12px; margin-top: 16px;">This code expires in 10 minutes</p>
                  </div>
                  <p style="color: #475569; font-size: 12px; text-align: center; margin-top: 24px;">If you didn't request this code, you can safely ignore this email.</p>
                </div>
              `,
            }),
          });
        }
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "OTP sent" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Send OTP error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
