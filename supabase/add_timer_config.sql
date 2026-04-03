-- ============================================================
-- MIGRATION: Adiciona coluna timer_config à workout_blocks
-- Execute este SQL no Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. Adiciona coluna JSONB com default FOR_TIME
ALTER TABLE public.workout_blocks
ADD COLUMN IF NOT EXISTS timer_config JSONB
DEFAULT '{"type": "FOR_TIME", "time_cap_seconds": 900}'::jsonb;

-- 2. Migra dados existentes (converte block_type + time_cap_seconds → timer_config)
UPDATE public.workout_blocks
SET timer_config = jsonb_build_object(
  'type', block_type,
  'time_cap_seconds', time_cap_seconds
)
WHERE timer_config IS NULL
   OR timer_config = '{"type": "FOR_TIME", "time_cap_seconds": 900}'::jsonb;
