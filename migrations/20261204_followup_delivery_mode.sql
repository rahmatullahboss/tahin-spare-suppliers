-- Additive migration, intentionally separate from the baseline schema fingerprint.
ALTER TABLE public.email_followup_drafts ADD COLUMN IF NOT EXISTS delivery_mode TEXT NOT NULL DEFAULT 'unreviewed' CHECK (delivery_mode IN ('unreviewed','reply','new'));
