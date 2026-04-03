-- WOD Real-Time Event System (Brave TV) Schema

-- 1. Tabela Base: Informações gerais do treino atual (WOD)
CREATE TABLE public.workouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT
);

-- 2. Blocos do treino (ex: Aquecimento, WOD, Alongamento)
CREATE TABLE public.workout_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workout_id UUID REFERENCES public.workouts(id) ON DELETE CASCADE,
    block_order INTEGER NOT NULL,
    block_type TEXT NOT NULL, -- 'AMRAP', 'EMOM', 'FOR_TIME', 'REST'
    time_cap_seconds INTEGER NOT NULL,
    content TEXT,
    sponsor_logo_url TEXT,
    sponsor_slogan TEXT,
    timer_config JSONB DEFAULT '{"type": "FOR_TIME", "time_cap_seconds": 900}'::jsonb
);

-- 3. Alertas Dinâmicos (Botões do Coach para TV)
CREATE TABLE public.quick_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    button_label TEXT NOT NULL,
    display_message TEXT NOT NULL,
    category_color TEXT DEFAULT 'bg-red-600'
);

-- 4. O Coração do Sistema: Tabela de Estado "Live"
-- Guardaremos apenas UMA linha nesta tabela que ditará tudo o que acontece na TV.
CREATE TABLE public.live_session (
    id INTEGER PRIMARY KEY CHECK (id = 1), -- Garante que haja só a linha 1
    current_workout_id UUID REFERENCES public.workouts(id),
    active_block_id UUID REFERENCES public.workout_blocks(id),
    timer_status TEXT DEFAULT 'STOPPED', -- 'RUNNING', 'PAUSED', 'STOPPED'
    timer_start_timestamp TIMESTAMPTZ,   -- O marco de quando o Play foi apertado
    paused_elapsed_seconds INTEGER DEFAULT 0, -- Memória do tempo em caso de Pause
    active_alert_id UUID REFERENCES public.quick_alerts(id),
    alert_triggered_at TIMESTAMPTZ,
    layout_geometry JSONB DEFAULT '{
      "timer":      { "x": 30, "y": 20, "w": 40, "h": 35, "visible": true },
      "wod_list":   { "x": 2,  "y": 5,  "w": 26, "h": 85, "visible": true },
      "sponsor":    { "x": 65, "y": 70, "w": 30, "h": 25, "visible": true },
      "alerts_bar": { "x": 10, "y": 85, "w": 80, "h": 12, "visible": true }
    }'::jsonb
);

-- Habilitar o WebSocket (Realtime) para que a TV escute em tempo hábil
ALTER PUBLICATION supabase_realtime ADD TABLE public.live_session;

-- Políticas de Segurança (Para acelerar, liberadas para o MVP)
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_session ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users" ON public.workouts FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.workouts FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON public.workout_blocks FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.workout_blocks FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON public.quick_alerts FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.quick_alerts FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON public.live_session FOR SELECT USING (true);
CREATE POLICY "Enable all access for all users" ON public.live_session FOR ALL USING (true);

-- Linha base inicial (A semente)
INSERT INTO public.live_session (id, timer_status, paused_elapsed_seconds, layout_geometry)
VALUES (1, 'STOPPED', 0, '{
  "timer":      { "x": 30, "y": 20, "w": 40, "h": 35, "visible": true },
  "wod_list":   { "x": 2,  "y": 5,  "w": 26, "h": 85, "visible": true },
  "sponsor":    { "x": 65, "y": 70, "w": 30, "h": 25, "visible": true },
  "alerts_bar": { "x": 10, "y": 85, "w": 80, "h": 12, "visible": true }
}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Alertas padrão de exemplo
INSERT INTO public.quick_alerts (button_label, display_message, category_color)
VALUES 
    ('Faltam 5 Minutos', 'Acelera! Faltam 5 Minutos', 'bg-yellow-500'),
    ('Time Cap Próximo', 'TIME CAP CHEGANDO!', 'bg-red-600'),
    ('WOD Encerrado', 'WOD FINALIZADO!', 'bg-blue-600')
ON CONFLICT DO NOTHING;
