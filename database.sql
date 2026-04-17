-- Run this command in the Supabase SQL Editor
CREATE TABLE public.invitations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  guest_name text NOT NULL,
  event_name text NOT NULL,
  event_date text NOT NULL,
  location text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Habilitar RLS (Row Level Security) para seguridad, pero daremos políticas abiertas temporalmente para simplificar tu desarrollo.
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access" ON public.invitations FOR SELECT USING (true);
CREATE POLICY "Allow public insert access" ON public.invitations FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access" ON public.invitations FOR UPDATE USING (true);

-- Run this command if the table already exists to add the is_used column:
-- ALTER TABLE public.invitations ADD COLUMN is_used BOOLEAN DEFAULT FALSE;
