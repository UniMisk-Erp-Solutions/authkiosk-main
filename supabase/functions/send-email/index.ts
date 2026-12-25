import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface EmailRequest {
  email: string;
  name: string;
  oathId: string;
  pdfUrl: string; // Legacy parameter - we'll fetch the actual PDF URL from database
}

serve(async (req: Request) => {
  // Handle CORS preflight requests - MUST return 204 for OPTIONS
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const { email, name, oathId }: EmailRequest = await req.json();

    console.log("📧 Sending certificate email to:", email);
    console.log("📧 Email details:", { name, oathId });

    if (!email || !name || !oathId) {
      console.error("❌ Missing required fields:", { email: !!email, name: !!name, oathId: !!oathId });
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch the actual certificate PDF URL from database
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("❌ Supabase credentials not configured");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch certificate PDF URL from database
    const { data: certificateData, error: dbError } = await supabase
      .from("oath_certificates")
      .select("certificate_url")
      .eq("oath_id", oathId)
      .single();

    if (dbError || !certificateData) {
      console.error("❌ Failed to fetch certificate URL from database:", dbError);
      return new Response(
        JSON.stringify({ error: "Certificate not found in database" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const certificatePdfUrl = certificateData.certificate_url;

    if (!certificatePdfUrl) {
      console.error("❌ Certificate PDF URL not available yet");
      return new Response(
        JSON.stringify({ error: "Certificate PDF is still being generated. Please try again in a moment." }),
        { status: 202, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("✅ Certificate PDF URL found:", certificatePdfUrl);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      console.error("❌ RESEND_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("✅ Resend API key found");

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #1a5f3a, #2d8f5e); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; background: #1a5f3a; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; margin: 20px 0; }
          .oath-id { background: #e8f5e9; padding: 10px 20px; border-radius: 5px; font-family: monospace; display: inline-block; }
          .footer { text-align: center; color: #666; margin-top: 20px; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🌿 Environmental Oath Certificate</h1>
          </div>
          <div class="content">
            <h2>Dear ${name},</h2>
            <p>Thank you for taking the Environmental Oath! Your commitment to protecting our planet is truly appreciated.</p>
            
            <p>Your Certificate ID:</p>
            <p class="oath-id">${oathId}</p>
            
            <p>You can download your certificate PDF directly by clicking the button below:</p>
            
            <p style="text-align: center;">
              <a href="${certificatePdfUrl}" class="button" download>Download Your Certificate PDF</a>
            </p>
            
            <p style="text-align: center; margin-top: 10px;">
              <small>Direct PDF link: <a href="${certificatePdfUrl}" style="color: #1a5f3a; word-break: break-all;">${certificatePdfUrl}</a></small>
            </p>
            
            <p>Share your commitment with friends and family, and inspire others to take the pledge too!</p>
            
            <div class="footer">
              <p>🌍 Together, we can make a difference!</p>
              <p>This certificate was issued on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    // Use fetch API directly for Resend
    console.log("📨 Calling Resend API...");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Oath Kiosk <noreply@oathkiosk.amitfibredecor.com>", // Use verified domain
        to: [email],
        subject: "Your Environmental Oath Certificate",
        html: emailHtml,
      }),
    });

    // Get response text first to log full response
    const responseText = await response.text();
    console.log("📨 Resend response status:", response.status);
    console.log("📨 Resend response body:", responseText);

    let result;
    try {
      result = JSON.parse(responseText);
    } catch (e) {
      console.error("❌ Failed to parse Resend response as JSON:", responseText);
      throw new Error(`Resend API returned invalid JSON: ${responseText}`);
    }

    if (!response.ok) {
      console.error("❌ Resend API error:", result);
      console.error("❌ Status:", response.status);
      console.error("❌ Response:", responseText);
      throw new Error(result.message || result.error || `Resend API error: ${response.status}`);
    }

    console.log("✅ Email sent successfully:", result);

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Error sending email:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
