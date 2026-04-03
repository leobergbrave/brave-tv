"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { FolderKanban, Plus, Trash2, Image as ImageIcon, Bell, ChevronUp, ChevronDown, Timer } from "lucide-react";
import {
  TimerType,
  TimerConfig,
  TimerStep,
  TIMER_TYPE_LABELS,
  TIMER_TYPE_DESCRIPTIONS,
  DEFAULT_TIMER_CONFIGS,
  getTimerConfig,
  formatDuration,
  getTotalDuration,
} from "@/lib/types";

export default function StudioPage() {
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedWorkout, setSelectedWorkout] = useState<any | null>(null);
  const [blocks, setBlocks] = useState<any[]>([]);

  useEffect(() => {
    loadWorkouts();
    loadAlerts();
  }, []);

  const loadWorkouts = async () => {
    const { data } = await supabase.from("workouts").select("*").order("date", { ascending: false });
    setWorkouts(data || []);
  };

  const loadAlerts = async () => {
    const { data } = await supabase.from("quick_alerts").select("*");
    setAlerts(data || []);
  };

  const selectWorkout = async (w: any) => {
    setSelectedWorkout(w);
    const { data } = await supabase
      .from("workout_blocks")
      .select("*")
      .eq("workout_id", w.id)
      .order("block_order", { ascending: true });
    setBlocks(data || []);
  };

  // --- Handlers Workout ---
  const handleCreateWorkout = async () => {
    const title = prompt("Digite o nome do novo WOD:");
    if (!title) return;
    const { data } = await supabase.from("workouts").insert([{ title }]).select().single();
    if (data) {
      loadWorkouts();
      selectWorkout(data);
    }
  };

  const createEmptyBlock = async () => {
    if (!selectedWorkout) return;
    const defaultConfig = DEFAULT_TIMER_CONFIGS.FOR_TIME;
    const newBlock = {
      workout_id: selectedWorkout.id,
      block_order: blocks.length + 1,
      block_type: "FOR_TIME",
      time_cap_seconds: 900,
      content: "Insira os exercícios aqui",
      timer_config: defaultConfig,
    };
    const { data } = await supabase.from("workout_blocks").insert([newBlock]).select().single();
    if (data) setBlocks((prev) => [...prev, data]);
  };

  const updateBlock = async (id: string, updates: any) => {
    await supabase.from("workout_blocks").update(updates).eq("id", id);
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, ...updates } : b)));
  };

  const deleteBlock = async (id: string) => {
    if (!confirm("Deletar este bloco?")) return;
    await supabase.from("workout_blocks").delete().eq("id", id);
    setBlocks(blocks.filter((b) => b.id !== id));
  };

  // --- Handler Image Upload ---
  const handleImageUpload = async (blockId: string, file: File) => {
    const ext = file.name.split(".").pop();
    const fileName = `${blockId}-${Date.now()}.${ext}`;
    updateBlock(blockId, { sponsor_slogan: "Fazendo Upload..." });
    const { error } = await supabase.storage.from("sponsors").upload(fileName, file);
    if (error) {
      alert("Erro ao subir imagem: Verifique se rodou o script de storage no Supabase.");
      updateBlock(blockId, { sponsor_slogan: "" });
      return;
    }
    const { data } = supabase.storage.from("sponsors").getPublicUrl(fileName);
    updateBlock(blockId, { sponsor_logo_url: data.publicUrl, sponsor_slogan: "Uploaded!" });
  };

  // --- Handler Timer Config ---
  const handleTimerTypeChange = (blockId: string, newType: TimerType) => {
    const config = { ...DEFAULT_TIMER_CONFIGS[newType] };
    const cap = getTotalDuration(config);
    updateBlock(blockId, {
      block_type: newType,
      time_cap_seconds: cap,
      timer_config: config,
    });
  };

  const handleTimerConfigUpdate = (blockId: string, block: any, partial: Partial<TimerConfig>) => {
    const current = getTimerConfig(block);
    const updated = { ...current, ...partial };
    const cap = getTotalDuration(updated);
    updateBlock(blockId, {
      time_cap_seconds: cap,
      timer_config: updated,
    });
  };

  // --- Handler Alertas ---
  const handleCreateAlert = async () => {
    const label = prompt("Título do Botão:");
    const msg = prompt("Mensagem que aparecerá gigante na TV:");
    if (!label || !msg) return;
    const { data } = await supabase
      .from("quick_alerts")
      .insert([{ button_label: label, display_message: msg, category_color: "bg-red-600" }])
      .select()
      .single();
    if (data) setAlerts((prev) => [...prev, data]);
  };

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans grid grid-cols-12 gap-8">
      {/* Coluna 1: Lista de Entidades Globais */}
      <div className="col-span-3 flex flex-col gap-8">
        <section className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold flex items-center">
              <FolderKanban className="mr-2" /> Meus Treinos
            </h2>
            <button
              onClick={handleCreateWorkout}
              className="bg-white text-black p-2 rounded-full hover:bg-zinc-300 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-col gap-2 relative">
            {workouts.map((w) => (
              <button
                key={w.id}
                onClick={() => selectWorkout(w)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  selectedWorkout?.id === w.id
                    ? "border-green-500 bg-zinc-800"
                    : "border-zinc-800 bg-black hover:border-zinc-700"
                }`}
              >
                <p className="font-bold">{w.title}</p>
                <p className="text-xs text-zinc-500">{new Date(w.date).toLocaleDateString()}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold flex items-center">
              <Bell className="mr-2" /> Alertas (Sons)
            </h2>
            <button
              onClick={handleCreateAlert}
              className="bg-zinc-800 text-white p-2 rounded-full hover:bg-zinc-700"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {alerts.map((a) => (
              <div key={a.id} className="p-3 bg-black border border-zinc-800 rounded-lg flex flex-col gap-1">
                <p className="font-bold text-sm tracking-tight">{a.button_label}</p>
                <p className="text-xs text-zinc-500 font-mono">&quot;{a.display_message}&quot;</p>
                <select
                  className="text-xs bg-zinc-800 p-1 mt-2 rounded border-none text-white outline-none"
                  value={a.category_color}
                  onChange={(e) =>
                    supabase
                      .from("quick_alerts")
                      .update({ category_color: e.target.value })
                      .eq("id", a.id)
                      .then(loadAlerts)
                  }
                >
                  <option value="bg-red-600">Vermelho</option>
                  <option value="bg-yellow-500">Amarelo</option>
                  <option value="bg-blue-600">Azul</option>
                  <option value="bg-green-600">Verde</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Coluna 2: Edição Mestre do WOD */}
      <div className="col-span-9 bg-zinc-900 border border-zinc-800 p-8 rounded-3xl relative min-h-[600px]">
        {!selectedWorkout ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600">
            <FolderKanban className="w-16 h-16 mb-4 opacity-50" />
            <p>Selecione um treino na lateral esquerda para desenhar seus blocos.</p>
          </div>
        ) : (
          <>
            <header className="border-b border-zinc-800 pb-6 mb-6 flex justify-between items-end">
              <div>
                <h1 className="text-4xl font-black uppercase tracking-tighter mb-2">
                  {selectedWorkout.title}
                </h1>
                <p className="text-zinc-500">Editor de Blocos</p>
              </div>
              <button className="bg-red-500/10 text-red-500 px-4 py-2 rounded-xl text-sm font-bold flex items-center">
                <Trash2 className="w-4 h-4 mr-2" />
                Apagar WOD
              </button>
            </header>

            <div className="flex flex-col gap-6">
              {blocks.map((block) => {
                const config = getTimerConfig(block);
                return (
                  <div key={block.id} className="bg-black border border-zinc-800 p-6 rounded-2xl flex gap-6">
                    <div className="flex-1 flex flex-col gap-4">
                      {/* Row 1: Type selector + Delete */}
                      <div className="flex gap-4">
                        <div className="flex-1 flex flex-col gap-1">
                          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center">
                            <Timer className="w-3 h-3 mr-1" /> Tipo de Cronômetro
                          </label>
                          <select
                            value={config.type}
                            onChange={(e) => handleTimerTypeChange(block.id, e.target.value as TimerType)}
                            className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg text-lg font-bold uppercase outline-none cursor-pointer"
                          >
                            {(Object.keys(TIMER_TYPE_LABELS) as TimerType[]).map((t) => (
                              <option key={t} value={t}>
                                {TIMER_TYPE_LABELS[t]}
                              </option>
                            ))}
                          </select>
                          <p className="text-[10px] text-zinc-600">{TIMER_TYPE_DESCRIPTIONS[config.type]}</p>
                        </div>

                        <div className="flex flex-col justify-end">
                          <button
                            onClick={() => deleteBlock(block.id)}
                            className="bg-zinc-900 hover:bg-zinc-800 p-4 border border-zinc-800 rounded-lg text-red-500 transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Row 2: Timer Config Fields */}
                      <TimerConfigFields
                        config={config}
                        onChange={(partial) => handleTimerConfigUpdate(block.id, block, partial)}
                      />

                      {/* Row 3: Duration Summary */}
                      <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900/50 rounded-lg">
                        <Timer className="w-3.5 h-3.5 text-zinc-500" />
                        <span className="text-xs text-zinc-400">
                          Duração total: <strong className="text-white">{formatDuration(getTotalDuration(config))}</strong>
                          {config.rounds && config.rounds > 1 && (
                            <> · {config.rounds} rounds</>
                          )}
                        </span>
                      </div>

                      {/* Row 4: Content */}
                      <textarea
                        value={block.content || ""}
                        onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                        className="bg-zinc-900 border border-zinc-800 p-4 rounded-lg w-full min-h-[100px] outline-none placeholder:text-zinc-700 font-mono text-zinc-300"
                        placeholder="21-15-9... Thrusters... Pull-ups..."
                      />
                    </div>

                    {/* Sponsor Info Upload */}
                    <div className="w-[280px] border-l border-zinc-800 pl-6 flex flex-col gap-4">
                      <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center">
                        <ImageIcon className="w-3 h-3 mr-1" /> Patrocinador
                      </h4>
                      <label className="bg-zinc-900 hover:bg-zinc-800 transition-colors border border-dashed border-zinc-600 rounded-xl h-24 flex items-center justify-center cursor-pointer overflow-hidden relative group">
                        {block.sponsor_logo_url ? (
                          <img src={block.sponsor_logo_url} className="w-full h-full object-contain p-2" />
                        ) : (
                          <span className="text-xs text-zinc-500 text-center font-medium">
                            Clique p/ Enviar
                            <br />
                            Logo (PNG/JPG)
                          </span>
                        )}
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) =>
                            e.target.files?.[0] && handleImageUpload(block.id, e.target.files[0])
                          }
                        />
                      </label>
                      <input
                        type="text"
                        value={block.sponsor_slogan || ""}
                        onChange={(e) => updateBlock(block.id, { sponsor_slogan: e.target.value })}
                        className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg text-sm w-full outline-none placeholder:text-zinc-700"
                        placeholder="Slogan Rápido..."
                      />
                    </div>
                  </div>
                );
              })}

              <button
                onClick={createEmptyBlock}
                className="border-2 border-dashed border-zinc-800 hover:border-zinc-600 rounded-2xl p-6 text-zinc-500 font-bold uppercase tracking-widest flex justify-center items-center gap-2 transition-colors"
              >
                <Plus /> Adicionar Bloco ao Treino
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sub-component: Campos condicionais do timer
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function TimerConfigFields({
  config,
  onChange,
}: {
  config: TimerConfig;
  onChange: (partial: Partial<TimerConfig>) => void;
}) {
  switch (config.type) {
    case "FOR_TIME":
    case "AMRAP":
    case "REST":
      return (
        <div className="flex gap-4">
          <TimeInput
            label="Time Cap"
            seconds={config.time_cap_seconds || 0}
            onChange={(s) => onChange({ time_cap_seconds: s })}
          />
        </div>
      );

    case "EMOM":
      return (
        <div className="flex gap-4">
          <TimeInput
            label="Tempo de Ciclo (Work)"
            seconds={config.work_seconds || 60}
            onChange={(s) => onChange({ work_seconds: s })}
          />
          <NumberInput
            label="Rounds"
            value={config.rounds || 1}
            onChange={(v) => onChange({ rounds: v })}
            min={1}
            max={100}
          />
        </div>
      );

    case "TABATA":
      return (
        <div className="flex gap-4">
          <TimeInput
            label="Work"
            seconds={config.work_seconds || 40}
            onChange={(s) => onChange({ work_seconds: s })}
          />
          <TimeInput
            label="Rest"
            seconds={config.rest_seconds || 20}
            onChange={(s) => onChange({ rest_seconds: s })}
          />
          <NumberInput
            label="Rounds"
            value={config.rounds || 1}
            onChange={(v) => onChange({ rounds: v })}
            min={1}
            max={100}
          />
        </div>
      );

    case "VARIABLE_INTERVAL":
      return <StepBuilder config={config} onChange={onChange} />;

    default:
      return null;
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sub-component: Time Input (Min + Sec)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function TimeInput({
  label,
  seconds,
  onChange,
}: {
  label: string;
  seconds: number;
  onChange: (seconds: number) => void;
}) {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;

  return (
    <div className="flex-1 flex flex-col gap-1">
      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{label}</label>
      <div className="flex gap-2">
        <div className="flex-1 flex items-center bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg">
          <input
            type="number"
            min={0}
            max={999}
            value={min}
            onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0) * 60 + sec)}
            className="bg-transparent border-none outline-none font-bold text-lg w-full text-right tabular-nums"
          />
          <span className="text-zinc-500 text-xs ml-1 uppercase">min</span>
        </div>
        <div className="flex-1 flex items-center bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg">
          <input
            type="number"
            min={0}
            max={59}
            value={sec}
            onChange={(e) => onChange(min * 60 + Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
            className="bg-transparent border-none outline-none font-bold text-lg w-full text-right tabular-nums"
          />
          <span className="text-zinc-500 text-xs ml-1 uppercase">seg</span>
        </div>
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sub-component: Number Input
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function NumberInput({
  label,
  value,
  onChange,
  min = 1,
  max = 100,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="flex flex-col gap-1 w-[120px]">
      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{label}</label>
      <div className="flex items-center bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Math.max(min, Math.min(max, parseInt(e.target.value) || min)))}
          className="bg-transparent border-none outline-none font-bold text-lg w-full text-center tabular-nums"
        />
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Sub-component: Step Builder (VARIABLE_INTERVAL)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function StepBuilder({
  config,
  onChange,
}: {
  config: TimerConfig;
  onChange: (partial: Partial<TimerConfig>) => void;
}) {
  const steps = config.steps || [];
  const rounds = config.rounds || 1;

  const updateStep = (idx: number, partial: Partial<TimerStep>) => {
    const updated = steps.map((s, i) => (i === idx ? { ...s, ...partial } : s));
    onChange({ steps: updated });
  };

  const addStep = () => {
    onChange({
      steps: [
        ...steps,
        { name: "Novo Step", duration_seconds: 30, intensity: "WORK", direction: "DOWN" },
      ],
    });
  };

  const removeStep = (idx: number) => {
    if (steps.length <= 1) return;
    onChange({ steps: steps.filter((_, i) => i !== idx) });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= steps.length) return;
    const copy = [...steps];
    [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
    onChange({ steps: copy });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
          Steps da Sequência
        </label>
        <NumberInput label="Rounds" value={rounds} onChange={(v) => onChange({ rounds: v })} min={1} max={50} />
      </div>

      <div className="flex flex-col gap-2">
        {steps.map((step, idx) => (
          <div
            key={idx}
            className={`flex items-center gap-2 p-3 rounded-xl border ${
              step.intensity === "WORK"
                ? "border-green-900/50 bg-green-950/20"
                : "border-red-900/50 bg-red-950/20"
            }`}
          >
            {/* Reorder buttons */}
            <div className="flex flex-col gap-0.5">
              <button
                onClick={() => moveStep(idx, -1)}
                disabled={idx === 0}
                className="p-0.5 rounded text-zinc-500 hover:text-white disabled:opacity-20 transition-colors"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => moveStep(idx, 1)}
                disabled={idx === steps.length - 1}
                className="p-0.5 rounded text-zinc-500 hover:text-white disabled:opacity-20 transition-colors"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Step number */}
            <span className="text-[10px] text-zinc-600 font-bold w-5 text-center">{idx + 1}</span>

            {/* Name */}
            <input
              value={step.name}
              onChange={(e) => updateStep(idx, { name: e.target.value })}
              className="flex-1 bg-zinc-900 border border-zinc-800 p-2 rounded-lg text-sm font-bold outline-none min-w-0"
              placeholder="Nome do exercício"
            />

            {/* Duration */}
            <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden w-[110px]">
              <input
                type="number"
                min={1}
                value={Math.floor(step.duration_seconds / 60)}
                onChange={(e) =>
                  updateStep(idx, {
                    duration_seconds: Math.max(1, (parseInt(e.target.value) || 0) * 60 + (step.duration_seconds % 60)),
                  })
                }
                className="bg-transparent outline-none text-sm font-bold w-10 text-right p-2 tabular-nums"
              />
              <span className="text-zinc-500 text-[9px]">:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={step.duration_seconds % 60}
                onChange={(e) =>
                  updateStep(idx, {
                    duration_seconds:
                      Math.floor(step.duration_seconds / 60) * 60 +
                      Math.min(59, Math.max(0, parseInt(e.target.value) || 0)),
                  })
                }
                className="bg-transparent outline-none text-sm font-bold w-10 p-2 tabular-nums"
              />
            </div>

            {/* Intensity Toggle */}
            <button
              onClick={() =>
                updateStep(idx, { intensity: step.intensity === "WORK" ? "REST" : "WORK" })
              }
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-colors ${
                step.intensity === "WORK"
                  ? "bg-green-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {step.intensity}
            </button>

            {/* Remove */}
            <button
              onClick={() => removeStep(idx)}
              disabled={steps.length <= 1}
              className="p-1.5 rounded-lg text-zinc-600 hover:text-red-500 disabled:opacity-20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={addStep}
        className="border border-dashed border-zinc-700 rounded-xl py-2 text-zinc-500 text-xs font-bold uppercase tracking-widest hover:border-zinc-500 hover:text-zinc-300 transition-colors flex items-center justify-center gap-1"
      >
        <Plus className="w-3.5 h-3.5" /> Adicionar Step
      </button>
    </div>
  );
}
