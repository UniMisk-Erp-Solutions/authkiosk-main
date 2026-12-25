import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get oath ID from URL
    const url = new URL(req.url);
    const oathId = url.searchParams.get('oathId');

    if (!oathId) {
      throw new Error('Oath ID is required');
    }

    console.log('Verifying certificate:', oathId);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Query certificate data
    const { data: certificate, error } = await supabase
      .from('oath_certificates')
      .select('*')
      .eq('oath_id', oathId)
      .single();

    if (error || !certificate) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'Certificate not found' 
        }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Certificate found:', certificate.name);

    return new Response(
      JSON.stringify({
        success: true,
        certificate: {
          oathId: certificate.oath_id,
          name: certificate.name,
          oathText: certificate.oath_text,
          language: certificate.language,
          photoUrl: certificate.photo_url,
          createdAt: certificate.created_at,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error verifying certificate:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
