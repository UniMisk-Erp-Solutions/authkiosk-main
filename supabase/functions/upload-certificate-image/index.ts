// supabase/functions/upload-certificate-image/index.ts
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.86.0";

const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface UploadRequest {
    oathId: string;

    // Preferred (new)
    fileName?: string;          // e.g. certificate_<oathId>.pdf
    contentType?: string;       // "application/pdf" or "image/png"
    base64Data?: string;        // base64 WITHOUT data: prefix

    // Legacy (backward compatibility)
    imageData?: string;         // data:<mime>;base64,<...>
    isPdf?: boolean;            // legacy hint
}

function jsonResponse(status: number, payload: unknown) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
}

function extractBase64(body: UploadRequest): { base64: string; detectedMime?: string } {
    if (body.base64Data && typeof body.base64Data === "string") {
        return { base64: body.base64Data };
    }

    if (body.imageData && typeof body.imageData === "string") {
        // imageData can be data:<mime>;base64,<...>
        const match = body.imageData.match(/^data:([^;]+);base64,(.*)$/);
        if (match) {
            return { detectedMime: match[1], base64: match[2] };
        }
        // If someone mistakenly passed raw base64 here
        return { base64: body.imageData };
    }

    throw new Error("Missing certificate data. Provide base64Data or imageData.");
}

function base64ToBytes(b64: string): Uint8Array {
    // atob expects no whitespace
    const clean = b64.replace(/\s/g, "");
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
}

function resolveFileMeta(req: UploadRequest, detectedMime?: string): { contentType: string; ext: "pdf" | "png" } {
    // Prefer explicit contentType
    let contentType = req.contentType?.trim();

    if (!contentType) {
        // Try detected mime from data URL
        if (detectedMime) contentType = detectedMime;

        // Legacy fallback
        if (!contentType) {
            const isPdf = req.isPdf === true || (req.imageData?.includes("application/pdf") ?? false);
            contentType = isPdf ? "application/pdf" : "image/png";
        }
    }

    const lower = contentType.toLowerCase();
    const ext: "pdf" | "png" = lower.includes("pdf") ? "pdf" : "png";
    // Normalize contentType
    contentType = ext === "pdf" ? "application/pdf" : "image/png";

    return { contentType, ext };
}

function safeKeySegment(name: string): string {
    // Avoid weird path traversals, keep it simple
    return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function resolveFileKey(oathId: string, fileName: string | undefined, ext: "pdf" | "png"): string {
    const finalName = fileName ? safeKeySegment(fileName) : `${safeKeySegment(oathId)}.${ext}`;
    return `certificates/${finalName}`;
}

serve(async (req: Request) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });

    try {
        console.log("📤 upload-certificate-image: request received");

        const body = (await req.json()) as UploadRequest;
        console.log("📤 keys:", Object.keys(body ?? {}));

        const oathId = body?.oathId?.trim();
        if (!oathId) return jsonResponse(400, { error: "Missing oathId" });

        // Extract base64
        const { base64, detectedMime } = extractBase64(body);
        const bytes = base64ToBytes(base64);

        // Resolve file meta
        const { contentType, ext } = resolveFileMeta(body, detectedMime);
        const fileKey = resolveFileKey(oathId, body.fileName, ext);

        console.log("📁 File:");
        console.log("   - oathId:", oathId);
        console.log("   - fileKey:", fileKey);
        console.log("   - contentType:", contentType);
        console.log("   - size bytes:", bytes.byteLength);

        const supabase = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        );
        const bucket = supabase.storage.from("oath-certificates");

        const { error: uploadError } = await bucket.upload(fileKey, bytes, { contentType, upsert: true });
        if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);

        const { data: { publicUrl } } = bucket.getPublicUrl(fileKey);
        console.log("✅ Upload success:", publicUrl);

        return jsonResponse(200, {
            success: true,
            publicUrl,
            // legacy fields
            imageUrl: publicUrl,
            fileUrl: publicUrl,
            fileKey,
        });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("❌ upload-certificate-image error:", msg);
        return jsonResponse(500, { error: msg });
    }
});
