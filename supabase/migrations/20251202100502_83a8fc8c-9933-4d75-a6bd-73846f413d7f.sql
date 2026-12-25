-- Create oath_certificates table
CREATE TABLE public.oath_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oath_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  language TEXT NOT NULL,
  oath_text TEXT NOT NULL,
  photo_url TEXT,
  certificate_url TEXT,
  qr_code_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.oath_certificates ENABLE ROW LEVEL SECURITY;

-- Allow public read access for verification
CREATE POLICY "Anyone can verify certificates"
  ON public.oath_certificates
  FOR SELECT
  USING (true);

-- Allow insert for new certificates (no auth required)
CREATE POLICY "Anyone can create certificates"
  ON public.oath_certificates
  FOR INSERT
  WITH CHECK (true);

-- Create index on oath_id for fast lookups
CREATE INDEX idx_oath_certificates_oath_id ON public.oath_certificates(oath_id);

-- Create storage bucket for photos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('oath-photos', 'oath-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage bucket for certificates
INSERT INTO storage.buckets (id, name, public) 
VALUES ('oath-certificates', 'oath-certificates', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for oath-photos bucket
CREATE POLICY "Anyone can upload oath photos"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'oath-photos');

CREATE POLICY "Anyone can view oath photos"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'oath-photos');

-- Storage policies for oath-certificates bucket
CREATE POLICY "Anyone can upload certificates"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'oath-certificates');

CREATE POLICY "Anyone can view certificates"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'oath-certificates');