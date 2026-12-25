import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CertificateRequest {
  name: string;
  email?: string;
  oathText: string;
  language: string;
  photo: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { name, email, oathText, language, photo }: CertificateRequest = await req.json();

    console.log("Generating certificate for:", name);

    if (!name || !oathText || !language || !photo) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate unique oath ID
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
    const oathId = `OATH-2025-${randomStr}-${timestamp.toString().slice(-4)}`;

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Convert base64 photo to buffer
    const base64Data = photo.replace(/^data:image\/\w+;base64,/, "");
    const photoBuffer = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));

    // Upload photo to Supabase storage
    const { error: photoError } = await supabase.storage
      .from("oath-photos")
      .upload(`${oathId}.jpg`, photoBuffer, {
        contentType: "image/jpeg",
        upsert: false,
      });

    if (photoError) {
      console.error("Photo upload error:", photoError);
      throw new Error("Failed to upload photo");
    }

    const { data: { publicUrl: photoUrl } } = supabase.storage
      .from("oath-photos")
      .getPublicUrl(`${oathId}.jpg`);

    console.log("Photo uploaded:", photoUrl);

    // The frontend uploads the visual PDF to this path right after this call
    const { data: { publicUrl: pdfUrl } } = supabase.storage
      .from("oath-certificates")
      .getPublicUrl(`certificates/certificate_${oathId}.pdf`);

    // Create verification URL - ensure no double slashes
    const origin = req.headers.get("origin") || "https://oath-kiosk-2026.vercel.app";
    const cleanOrigin = origin.replace(/\/+$/, ""); // Remove trailing slashes
    const verificationUrl = `${cleanOrigin}/verify/${oathId}`;

    // Store certificate data in database immediately (PDF URL will be updated by frontend)
    const { data: certificateData, error: dbError } = await supabase
      .from("oath_certificates")
      .insert({
        oath_id: oathId,
        name,
        phone: null,
        email: email || null,
        language,
        oath_text: oathText,
        photo_url: photoUrl,
        certificate_url: pdfUrl, // Will be updated by frontend after visual PDF upload
      })
      .select()
      .single();

    if (dbError) {
      console.error("Database error:", dbError);
      throw new Error(`Failed to save certificate: ${dbError.message}`);
    }

    console.log("Certificate saved to database:", oathId);

    // Return response immediately - PDF will be ready shortly
    return new Response(
      JSON.stringify({
        success: true,
        oathId,
        verificationUrl,
        photoUrl,
        pdfUrl,
        certificate: certificateData,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Error generating certificate:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
