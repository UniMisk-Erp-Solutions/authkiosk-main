# Certificate Visual PDF Generation - Troubleshooting Document

## Current Issue

**Problem:** The QR code is showing a plain PDF certificate without the visual background image (`certificate_bg.png`). The certificate should display:
- Background image with decorative design
- User's photo
- Name
- Oath text
- All styled properly

**Current Behavior:** When scanning the QR code, users see a basic PDF certificate without the visual background image.

---

## File Structure

```
oath-pledge-forge-main/
├── src/
│   ├── pages/
│   │   └── Certificate.tsx          # Main certificate display & PDF generation
│   ├── lib/
│   │   └── certificate.ts           # Certificate API functions
│   └── integrations/
│       └── supabase/
│           └── client.ts            # Supabase client
├── supabase/
│   └── functions/
│       ├── generate-certificate/
│       │   └── index.ts             # Creates certificate record & basic PDF
│       └── upload-certificate-image/
│           └── index.ts             # Uploads visual PDF to R2
├── public/
│   └── images/
│       └── certificate_bg.png       # Background image for certificate
└── package.json                      # Dependencies (jsPDF, html-to-image)
```

---

## Current Implementation Flow

### 1. Certificate Display (`src/pages/Certificate.tsx`)

**Location:** Lines 160-195

The certificate is displayed using:
```tsx
<div 
  ref={certificateRef}
  className="relative bg-white rounded-2xl shadow-xl overflow-hidden w-full"
  style={{
    backgroundImage: `url('${window.location.origin}/images/certificate_bg.png')`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    aspectRatio: "3/4",
    width: "100%",
    maxWidth: "600px",
  }}
>
  {/* Photo at 38% */}
  {/* Name at 55% */}
  {/* Oath text at 63% */}
</div>
```

### 2. PDF Generation (`src/pages/Certificate.tsx`)

**Location:** Lines 70-115

**Current Process:**
1. Wait 1 second for certificate to render
2. Capture certificate element as PNG using `html-to-image` library
3. Convert PNG to PDF using `jsPDF`
4. Upload PDF to R2 via edge function
5. QR code points to PDF URL

**Code:**
```typescript
// Generate PNG from certificate element
const certificateImageDataUrl = await toPng(certificateRef.current, {
  quality: 1.0,
  pixelRatio: 3,
  backgroundColor: "#ffffff",
  width: 1200,
  height: 1600,
});

// Convert to PDF
const pdf = new jsPDF({
  orientation: 'portrait',
  unit: 'mm',
  format: [210, 297] // A4
});
pdf.addImage(certificateImageDataUrl, 'PNG', x, y, width, height);
```

### 3. Upload to R2 (`supabase/functions/upload-certificate-image/index.ts`)

**Location:** Lines 137-200

Receives base64 PDF data and uploads to Cloudflare R2.

---

## Root Cause Analysis

### Potential Issues:

1. **Background Image Not Loading**
   - The `certificate_bg.png` might not be loaded when `html-to-image` captures the element
   - CSS background images sometimes don't render in canvas captures
   - The image path might be incorrect or inaccessible

2. **Timing Issue**
   - Only 1 second wait might not be enough for background image to load
   - Images might load asynchronously after the element is rendered

3. **html-to-image Limitations**
   - `html-to-image` library might not capture CSS background images properly
   - External images might be blocked by CORS
   - Background images might need to be embedded differently

4. **Image Path Issue**
   - `window.location.origin` might not resolve correctly in all environments
   - The background image might not be accessible from the capture context

---

## What Was Attempted

### Attempt 1: QR Code Points to Verification Page
- **Change:** QR code pointed to `/verify/{oathId}` page
- **Result:** Still showed plain certificate, not visual one
- **Files Changed:** `src/pages/Certificate.tsx`, `src/pages/Verify.tsx`

### Attempt 2: Generate PNG and Upload to R2
- **Change:** Generate visual certificate as PNG image, upload to R2
- **Result:** QR code pointed to PNG, but background image still missing
- **Files Changed:** `src/pages/Certificate.tsx`, `supabase/functions/upload-certificate-image/index.ts`

### Attempt 3: Convert PNG to PDF
- **Change:** Convert captured PNG to PDF using jsPDF, upload PDF to R2
- **Result:** PDF generated but background image still not appearing
- **Files Changed:** `src/pages/Certificate.tsx`, `package.json` (added jsPDF)

---

## Technical Details

### Dependencies Used:
- `html-to-image`: ^1.11.13 (for capturing HTML element as image)
- `jspdf`: Latest (for PDF generation)
- `qrcode`: ^1.5.4 (for QR code generation)

### Background Image:
- **Path:** `/public/images/certificate_bg.png`
- **Usage:** CSS `backgroundImage` property
- **Size:** Should be high resolution for PDF quality

### Certificate Element Structure:
```tsx
<div ref={certificateRef} style={{ backgroundImage: "url(...)" }}>
  <img src={photo} />  {/* User photo */}
  <p>{name}</p>        {/* User name */}
  <p>{oathText}</p>    {/* Oath text */}
</div>
```

---

## Recommended Solutions

### Solution 1: Preload Background Image (RECOMMENDED)

**Problem:** Background image might not be loaded when capture happens.

**Fix:**
```typescript
// Before capturing, ensure background image is loaded
const bgImage = new Image();
bgImage.src = `${window.location.origin}/images/certificate_bg.png`;
await new Promise((resolve) => {
  bgImage.onload = resolve;
  bgImage.onerror = resolve; // Continue even if fails
});

// Wait longer for all images to load
await new Promise(resolve => setTimeout(resolve, 2000));
```

### Solution 2: Use Canvas to Draw Certificate

**Problem:** html-to-image might not capture CSS backgrounds properly.

**Fix:** Instead of capturing HTML, draw everything on canvas:
```typescript
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
canvas.width = 1200;
canvas.height = 1600;

// Draw background image
const bgImg = new Image();
bgImg.src = `${window.location.origin}/images/certificate_bg.png`;
await new Promise(resolve => bgImg.onload = resolve);
ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);

// Draw user photo
const photoImg = new Image();
photoImg.src = photo;
await new Promise(resolve => photoImg.onload = resolve);
ctx.drawImage(photoImg, x, y, width, height);

// Draw text
ctx.fillText(name, x, y);
// ... etc
```

### Solution 3: Embed Background as Base64

**Problem:** External image URLs might not work in PDF.

**Fix:** Convert background image to base64 and embed:
```typescript
// Fetch background image and convert to base64
const bgResponse = await fetch(`${window.location.origin}/images/certificate_bg.png`);
const bgBlob = await bgResponse.blob();
const bgBase64 = await blobToBase64(bgBlob);

// Use base64 in CSS
certificateRef.current.style.backgroundImage = `url('${bgBase64}')`;
```

### Solution 4: Use Different Library

**Problem:** html-to-image might have limitations.

**Alternative Libraries:**
- `dom-to-image` (older, but might work better)
- `html2canvas` (more reliable for backgrounds)
- `puppeteer` (server-side, more reliable but heavier)

---

## Debugging Steps

### Step 1: Check if Background Image Loads
```typescript
// Add this before capture
const bgImg = new Image();
bgImg.onload = () => console.log("✅ Background image loaded");
bgImg.onerror = () => console.error("❌ Background image failed to load");
bgImg.src = `${window.location.origin}/images/certificate_bg.png`;
```

### Step 2: Check Captured Image
```typescript
// After capture, check if background is in the image
const img = new Image();
img.src = certificateImageDataUrl;
img.onload = () => {
  // Open in new window to inspect
  window.open(certificateImageDataUrl);
};
```

### Step 3: Check PDF Content
```typescript
// After PDF generation, download and inspect
const pdfBlob = new Blob([pdfBlob], { type: 'application/pdf' });
const url = URL.createObjectURL(pdfBlob);
window.open(url); // Check if background appears
```

### Step 4: Check Console Logs
Look for:
- "✅ Visual certificate image generated"
- "✅ Visual certificate PDF generated"
- "✅ Certificate PDF uploaded to R2"
- Any error messages

---

## Current Code Locations

### Key Files:

1. **Certificate Display & PDF Generation:**
   - File: `src/pages/Certificate.tsx`
   - Lines: 38-167 (generateCert function)
   - Lines: 210-245 (certificate display JSX)

2. **Upload Function:**
   - File: `supabase/functions/upload-certificate-image/index.ts`
   - Lines: 137-200 (main handler)

3. **Background Image:**
   - File: `public/images/certificate_bg.png`
   - Referenced in: `src/pages/Certificate.tsx` line 166

---

## Next Steps

1. **Immediate Fix:** Implement Solution 1 (preload background image) with longer wait time
2. **If that fails:** Try Solution 2 (canvas-based rendering)
3. **If still fails:** Consider Solution 3 (base64 embedding) or Solution 4 (different library)

---

## Environment Variables Required

Make sure these are set in Supabase Secrets:
- `CLOUDFLARE_R2_ENDPOINT`
- `CLOUDFLARE_R2_ACCESS_KEY_ID`
- `CLOUDFLARE_R2_SECRET_ACCESS_KEY`
- `CLOUDFLARE_R2_BUCKET_NAME`
- `CLOUDFLARE_R2_PUBLIC_URL` (must be public CDN domain, not R2 direct URL)

---

## Testing Checklist

- [ ] Background image exists at `/public/images/certificate_bg.png`
- [ ] Background image loads in browser (check Network tab)
- [ ] Certificate element displays correctly on screen
- [ ] Captured PNG includes background image (check in browser)
- [ ] PDF includes background image (download and check)
- [ ] PDF uploads to R2 successfully
- [ ] QR code points to correct R2 URL
- [ ] QR code opens PDF with background image

---

## Contact Information for Further Help

If you need to get help from others, share:
1. This document
2. Browser console logs
3. Network tab showing image loads
4. Screenshot of certificate on screen vs PDF from QR code
5. The actual PDF file downloaded from QR code

---

**Last Updated:** December 2024
**Status:** Background image not appearing in PDF capture

