import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface SMSRequest {
    phone: string;
    name: string;
    pdfUrl: string;
}

serve(async (req: Request) => {
    // Handle CORS preflight requests - MUST return 204 for OPTIONS
    if (req.method === "OPTIONS") {
        return new Response(null, { status: 204, headers: corsHeaders });
    }

    try {
        const { phone, name, pdfUrl }: SMSRequest = await req.json();

        // Mask phone number for logging (show first 3 and last 4 digits)
        const maskedPhone = phone.length > 7
            ? `${phone.substring(0, 3)}****${phone.substring(phone.length - 4)}`
            : "****";
        console.log("📩 Incoming SMS request:", { phone: maskedPhone, name, pdfUrl });

        // Validate phone number
        if (!phone || !phone.startsWith("+")) {
            console.error("❌ Invalid phone number format:", phone);
            return new Response(
                JSON.stringify({ success: false, error: "Phone number must start with +" }),
                { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // Validate PDF URL
        if (!pdfUrl || !pdfUrl.startsWith("https://")) {
            console.error("❌ Invalid PDF URL:", pdfUrl);
            return new Response(
                JSON.stringify({ success: false, error: "PDF URL must start with https://" }),
                { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // Validate name
        if (!name) {
            console.error("❌ Missing name field");
            return new Response(
                JSON.stringify({ success: false, error: "Name is required" }),
                { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // Get Twilio credentials from environment variables
        const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
        const authToken = Deno.env.get("TWILIO_AUTH_TOKEN");
        const fromNumber = Deno.env.get("TWILIO_SMS_FROM");

        if (!accountSid || !authToken || !fromNumber) {
            console.error("❌ Missing Twilio credentials:", {
                hasAccountSid: !!accountSid,
                hasAuthToken: !!authToken,
                hasFromNumber: !!fromNumber,
            });
            return new Response(
                JSON.stringify({ success: false, error: "Twilio credentials not configured" }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        console.log("✅ Twilio credentials found");
        console.log("📱 Using Twilio account:", accountSid.substring(0, 10) + "...");
        console.log("📱 From number:", fromNumber);

        // Construct SMS message
        const message = `Hi ${name}, your Oath Certificate is ready: ${pdfUrl}`;

        // Twilio REST API endpoint
        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

        // Create Basic Auth header (base64 encode SID:AUTH_TOKEN)
        const authHeader = "Basic " + btoa(`${accountSid}:${authToken}`);

        // Prepare form data
        const formData = new URLSearchParams();
        formData.append("To", phone);
        formData.append("From", fromNumber);
        formData.append("Body", message);

        console.log("📤 Sending SMS to Twilio API...");
        console.log("📤 To:", phone);
        console.log("📤 From:", fromNumber);

        // Send SMS via Twilio REST API
        const response = await fetch(twilioUrl, {
            method: "POST",
            headers: {
                "Authorization": authHeader,
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: formData.toString(),
        });

        // Get response text for debugging
        const responseText = await response.text();
        console.log("📥 Twilio response status:", response.status);
        console.log("📥 Twilio response body:", responseText);

        let result;
        try {
            result = JSON.parse(responseText);
        } catch (e) {
            console.error("❌ Failed to parse Twilio response as JSON:", responseText);
            return new Response(
                JSON.stringify({
                    success: false,
                    error: "Invalid response from Twilio API",
                    details: responseText
                }),
                { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        if (!response.ok) {
            console.error("❌ Twilio API error:", result);
            return new Response(
                JSON.stringify({
                    success: false,
                    error: result.message || `Twilio error: ${result.code || response.status}`,
                    details: result
                }),
                { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        console.log("✅ SMS sent successfully, SID:", result.sid);

        return new Response(
            JSON.stringify({ success: true, sid: result.sid }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
        console.error("❌ Error sending SMS:", errorMessage);
        console.error("❌ Error stack:", error instanceof Error ? error.stack : "No stack trace");
        return new Response(
            JSON.stringify({ success: false, error: errorMessage }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
});

