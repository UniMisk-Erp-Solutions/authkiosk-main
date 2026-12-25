# Environment Variables Setup Guide

This project uses environment variables in two places:

## 1. Supabase Secrets (Backend Edge Functions)

**Where:** Set via Supabase Dashboard or CLI  
**Used by:** All Supabase Edge Functions (`generate-certificate`, `send-email`, `send-whatsapp`, `verify-certificate`)

### How to Set Supabase Secrets:

**Option A: Via Supabase Dashboard**
1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **Edge Functions** → **Secrets**
3. Add each secret individually

**Option B: Via Supabase CLI**
```bash
supabase secrets set CLOUDFLARE_R2_ENDPOINT=your_endpoint
supabase secrets set CLOUDFLARE_R2_ACCESS_KEY_ID=your_access_key_id
supabase secrets set CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_secret_access_key
supabase secrets set CLOUDFLARE_R2_BUCKET_NAME=your_bucket_name
supabase secrets set CLOUDFLARE_R2_PUBLIC_URL=your_public_url
supabase secrets set RESEND_API_KEY=your_resend_api_key
supabase secrets set TWILIO_ACCOUNT_SID=your_twilio_account_sid
supabase secrets set TWILIO_AUTH_TOKEN=your_twilio_auth_token
supabase secrets set TWILIO_WHATSAPP_FROM=whatsapp:+1234567890
```

### Required Supabase Secrets:

```bash
# Cloudflare R2 Configuration
CLOUDFLARE_R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
CLOUDFLARE_R2_ACCESS_KEY_ID=your_r2_access_key_id
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
CLOUDFLARE_R2_BUCKET_NAME=your_bucket_name
CLOUDFLARE_R2_PUBLIC_URL=https://your-cdn-domain.com

# Email Service (Resend)
RESEND_API_KEY=re_your_resend_api_key

# WhatsApp Service (Twilio)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+1234567890

# Supabase (automatically available, but can be set explicitly)
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_ANON_KEY=your_anon_key
```

## 2. Frontend Environment Variables (.env file)

**Where:** `.env` file in project root  
**Used by:** React/Vite frontend application

### How to Set Frontend Variables:

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your values:
   ```bash
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
   ```

### Required Frontend Variables:

```bash
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

## Important Notes:

- ✅ **Supabase Secrets** are secure and not exposed to the client
- ✅ **Frontend `.env` variables** (prefixed with `VITE_`) are bundled into the client code - only use public keys here
- ⚠️ Never commit `.env` file to git (it's already in `.gitignore`)
- ⚠️ Never expose sensitive keys (like service role keys) in frontend variables

## Quick Setup Checklist:

- [ ] Set all Supabase secrets via dashboard or CLI
- [ ] Create `.env` file from `.env.example`
- [ ] Add `VITE_SUPABASE_URL` to `.env`
- [ ] Add `VITE_SUPABASE_PUBLISHABLE_KEY` to `.env`
- [ ] Verify `.env` is in `.gitignore`

