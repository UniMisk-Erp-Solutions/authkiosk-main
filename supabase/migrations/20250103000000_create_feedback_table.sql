-- Create feedback table
CREATE TABLE public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  oath_id TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Allow public insert for feedback (no auth required)
CREATE POLICY "Anyone can submit feedback"
  ON public.feedback
  FOR INSERT
  WITH CHECK (true);

-- Allow public read access for feedback (optional, for analytics)
CREATE POLICY "Anyone can read feedback"
  ON public.feedback
  FOR SELECT
  USING (true);

-- Create index on oath_id for fast lookups
CREATE INDEX idx_feedback_oath_id ON public.feedback(oath_id);

-- Create index on created_at for sorting
CREATE INDEX idx_feedback_created_at ON public.feedback(created_at);

