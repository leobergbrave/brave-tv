-- ============================================================
-- MIGRATION: Adiciona coluna layout_geometry à live_session
-- Execute este SQL no Supabase Dashboard > SQL Editor
-- ============================================================

ALTER TABLE public.live_session
ADD COLUMN IF NOT EXISTS layout_geometry JSONB DEFAULT '{
  "timer":      { "x": 30, "y": 20, "w": 40, "h": 35, "visible": true },
  "wod_list":   { "x": 2,  "y": 5,  "w": 26, "h": 85, "visible": true },
  "sponsor":    { "x": 65, "y": 70, "w": 30, "h": 25, "visible": true },
  "alerts_bar": { "x": 10, "y": 85, "w": 80, "h": 12, "visible": true }
}'::jsonb;

-- Garante que a linha existente tenha o valor default
UPDATE public.live_session
SET layout_geometry = '{
  "timer":      { "x": 30, "y": 20, "w": 40, "h": 35, "visible": true },
  "wod_list":   { "x": 2,  "y": 5,  "w": 26, "h": 85, "visible": true },
  "sponsor":    { "x": 65, "y": 70, "w": 30, "h": 25, "visible": true },
  "alerts_bar": { "x": 10, "y": 85, "w": 80, "h": 12, "visible": true }
}'::jsonb
WHERE id = 1 AND layout_geometry IS NULL;
