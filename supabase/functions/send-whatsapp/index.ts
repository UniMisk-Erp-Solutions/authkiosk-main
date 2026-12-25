import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface WhatsAppRequest {
  phone: string;
  name: string;
  oathId: string;
  pdfUrl: string; // Changed from verificationUrl to pdfUrl
}

serve(async (req: Request) => {
  // Handle CORS preflight requests - MUST return 204 for OPTIONS
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const { phone, name, oathId, pdfUrl }: WhatsAppRequest = await req.json();

    console.log("Sending WhatsApp message to:", phone);

    if (!phone || !name || !oathId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const fromNumber = Deno.env.get("TWILIO_WHATSAPP_FROM");

    if (!accountSid || !authToken || !fromNumber) {
      console.error("Missing Twilio credentials");
      throw new Error("Twilio credentials not configured");
    }

    console.log("Using Twilio account:", accountSid);
    console.log("From number:", fromNumber);

    // Format phone number for WhatsApp (should include country code)
    let formattedPhone = phone.replace(/\D/g, "");
    if (!formattedPhone.startsWith("91")) {
      formattedPhone = "91" + formattedPhone; // Default to India country code
    }

    console.log("Formatted phone:", formattedPhone);

    const message = `🌿 *Environmental Oath Certificate*

Dear ${name},

Thank you for taking the Environmental Oath! Your commitment to protecting our planet is truly appreciated.

📜 *Certificate ID:* ${oathId}

🔗 Download your certificate: ${pdfUrl}

Share your commitment with friends and family, and inspire others to take the pledge too!

🌍 Together, we can make a difference!`;

    // Send message via Twilio WhatsApp API
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    const formData = new URLSearchParams();
    formData.append("To", `whatsapp:+${formattedPhone}`);
    formData.append("From", `whatsapp:${fromNumber}`);
    formData.append("Body", message);

    console.log("Sending to Twilio API...");

    const response = await fetch(twilioUrl, {
      method: "POST",
      headers: {
        "Authorization": "Basic " + btoa(`${accountSid}:${authToken}`),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("Twilio API error:", result);
      throw new Error(result.message || `Twilio error: ${result.code}`);
    }

    console.log("WhatsApp message sent successfully:", result.sid);

    return new Response(
      JSON.stringify({ success: true, messageSid: result.sid }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Error sending WhatsApp:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
