import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AdminLayout from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Clock, CalendarX, Plus, Trash2, Save } from "lucide-react";

const API = import.meta.env.BASE_URL.replace(/\/$/, "");

const DAYS = [
  { label: "Lunes", value: 1 },
  { label: "Martes", value: 2 },
  { label: "Miércoles", value: 3 },
  { label: "Jueves", value: 4 },
  { label: "Viernes", value: 5 },
  { label: "Sábado", value: 6 },
  { label: "Domingo", value: 0 },
];

interface Rule {
  id: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  active: boolean;
}

interface Override {
  id: number;
  date: string;
  available: boolean;
  customStartTime: string | null;
  customEndTime: string | null;
  reason: string | null;
}

async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Error");
  }
  return res.json();
}

export default function Availability() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: rules = [] } = useQuery<Rule[]>({
    queryKey: ["availability-rules"],
    queryFn: () => apiFetch("/api/availability/rules"),
  });

  const { data: overrides = [] } = useQuery<Override[]>({
    queryKey: ["availability-overrides"],
    queryFn: () => apiFetch("/api/availability/overrides"),
  });

  const [newOverride, setNewOverride] = useState({ date: "", available: false, customStartTime: "", customEndTime: "", reason: "" });
  const [editingRules, setEditingRules] = useState<Record<number, { startTime: string; endTime: string; slotDurationMinutes: number }>>({});

  const ruleByDay = (dayOfWeek: number) => rules.find((r) => r.dayOfWeek === dayOfWeek);

  const createRule = useMutation({
    mutationFn: (data: any) => apiFetch("/api/availability/rules", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["availability-rules"] }); toast({ title: "Día habilitado" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateRule = useMutation({
    mutationFn: ({ id, ...data }: any) => apiFetch(`/api/availability/rules/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["availability-rules"] }); toast({ title: "Regla actualizada" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteRule = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/availability/rules/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["availability-rules"] }); toast({ title: "Día deshabilitado" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const addOverride = useMutation({
    mutationFn: (data: any) => apiFetch("/api/availability/overrides", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["availability-overrides"] });
      setNewOverride({ date: "", available: false, customStartTime: "", customEndTime: "", reason: "" });
      toast({ title: "Excepción guardada" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteOverride = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/availability/overrides/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["availability-overrides"] }); toast({ title: "Excepción eliminada" }); },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  function handleToggleDay(dayOfWeek: number, checked: boolean) {
    const existing = ruleByDay(dayOfWeek);
    if (checked && !existing) {
      createRule.mutate({ dayOfWeek, startTime: "09:00", endTime: "18:00", slotDurationMinutes: 60, active: true });
    } else if (!checked && existing) {
      deleteRule.mutate(existing.id);
    } else if (existing) {
      updateRule.mutate({ id: existing.id, active: checked });
    }
  }

  function handleSaveRule(dayOfWeek: number) {
    const rule = ruleByDay(dayOfWeek);
    const edits = editingRules[dayOfWeek];
    if (!edits || !rule) return;
    updateRule.mutate({ id: rule.id, ...edits });
    setEditingRules((prev) => { const n = { ...prev }; delete n[dayOfWeek]; return n; });
  }

  function setEdit(dayOfWeek: number, field: string, value: string | number) {
    const rule = ruleByDay(dayOfWeek);
    if (!rule) return;
    setEditingRules((prev) => ({
      ...prev,
      [dayOfWeek]: {
        startTime: rule.startTime,
        endTime: rule.endTime,
        slotDurationMinutes: rule.slotDurationMinutes,
        ...(prev[dayOfWeek] || {}),
        [field]: value,
      },
    }));
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-display font-bold text-primary">Horario de Disponibilidad</h1>
          <p className="text-muted-foreground mt-1">Configura los días y horarios en que aceptas citas.</p>
        </div>

        {/* Weekly Schedule */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">Horario Semanal</h2>
          </div>

          <div className="space-y-4">
            {DAYS.map(({ label, value }) => {
              const rule = ruleByDay(value);
              const isActive = !!rule;
              const edits = editingRules[value];
              const startTime = edits?.startTime ?? rule?.startTime ?? "09:00";
              const endTime = edits?.endTime ?? rule?.endTime ?? "18:00";
              const slotDuration = edits?.slotDurationMinutes ?? rule?.slotDurationMinutes ?? 60;
              const hasChanges = !!edits;

              return (
                <div key={value} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border transition-colors ${isActive ? "border-primary/20 bg-primary/5" : "border-gray-100 bg-gray-50"}`}>
                  <div className="flex items-center gap-3 min-w-[140px]">
                    <Switch
                      checked={isActive}
                      onCheckedChange={(checked) => handleToggleDay(value, checked)}
                    />
                    <span className={`font-medium ${isActive ? "text-gray-900" : "text-gray-400"}`}>{label}</span>
                  </div>

                  {isActive ? (
                    <div className="flex flex-wrap items-center gap-3 flex-1">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-500">Desde</label>
                        <Input
                          type="time"
                          value={startTime}
                          onChange={(e) => setEdit(value, "startTime", e.target.value)}
                          className="h-8 w-28 text-sm bg-white border-gray-300 text-gray-900"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-500">Hasta</label>
                        <Input
                          type="time"
                          value={endTime}
                          onChange={(e) => setEdit(value, "endTime", e.target.value)}
                          className="h-8 w-28 text-sm bg-white border-gray-300 text-gray-900"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-gray-500">Duración slot</label>
                        <select
                          value={slotDuration}
                          onChange={(e) => setEdit(value, "slotDurationMinutes", parseInt(e.target.value))}
                          className="h-8 px-2 rounded-md border border-gray-300 bg-white text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                          <option value={30}>30 min</option>
                          <option value={60}>1 hora</option>
                          <option value={90}>1.5 hrs</option>
                          <option value={120}>2 horas</option>
                        </select>
                      </div>
                      {hasChanges && (
                        <Button size="sm" className="h-8 gap-1" onClick={() => handleSaveRule(value)}>
                          <Save className="w-3 h-3" /> Guardar
                        </Button>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-gray-400 italic">No disponible</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Date Overrides */}
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <CalendarX className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold text-gray-900">Excepciones de Fechas</h2>
            <span className="text-sm text-muted-foreground ml-2">— Bloquear días específicos o cambiar horario</span>
          </div>

          {/* Add override form */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
            <h3 className="text-sm font-medium text-gray-700 mb-3">Agregar Excepción</h3>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Fecha</label>
                <Input
                  type="date"
                  min={today}
                  value={newOverride.date}
                  onChange={(e) => setNewOverride((p) => ({ ...p, date: e.target.value }))}
                  className="h-9 w-36 bg-white border-gray-300 text-gray-900"
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={newOverride.available}
                  onCheckedChange={(v) => setNewOverride((p) => ({ ...p, available: v }))}
                />
                <label className="text-sm text-gray-700">
                  {newOverride.available ? "Horario personalizado" : "Día bloqueado"}
                </label>
              </div>
              {newOverride.available && (
                <>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Desde</label>
                    <Input type="time" value={newOverride.customStartTime} onChange={(e) => setNewOverride((p) => ({ ...p, customStartTime: e.target.value }))} className="h-9 w-28 bg-white border-gray-300 text-gray-900" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Hasta</label>
                    <Input type="time" value={newOverride.customEndTime} onChange={(e) => setNewOverride((p) => ({ ...p, customEndTime: e.target.value }))} className="h-9 w-28 bg-white border-gray-300 text-gray-900" />
                  </div>
                </>
              )}
              <div>
                <label className="text-xs text-gray-500 block mb-1">Motivo (opcional)</label>
                <Input
                  placeholder="Ej. Feriado"
                  value={newOverride.reason}
                  onChange={(e) => setNewOverride((p) => ({ ...p, reason: e.target.value }))}
                  className="h-9 w-40 bg-white border-gray-300 text-gray-900"
                />
              </div>
              <Button
                onClick={() => addOverride.mutate({
                  date: newOverride.date,
                  available: newOverride.available,
                  customStartTime: newOverride.available ? newOverride.customStartTime || null : null,
                  customEndTime: newOverride.available ? newOverride.customEndTime || null : null,
                  reason: newOverride.reason || null,
                })}
                disabled={!newOverride.date || addOverride.isPending}
                className="h-9 gap-1"
              >
                <Plus className="w-4 h-4" /> Agregar
              </Button>
            </div>
          </div>

          {/* Overrides list */}
          {overrides.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-6">No hay excepciones configuradas.</p>
          ) : (
            <div className="space-y-2">
              {overrides.map((ov) => (
                <div key={ov.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50">
                  <div className="flex items-center gap-3">
                    <Badge variant={ov.available ? "default" : "destructive"}>
                      {ov.available ? "Horario especial" : "Bloqueado"}
                    </Badge>
                    <span className="font-medium text-gray-800 text-sm">{ov.date}</span>
                    {ov.available && ov.customStartTime && (
                      <span className="text-xs text-gray-500">{ov.customStartTime} – {ov.customEndTime}</span>
                    )}
                    {ov.reason && <span className="text-xs text-muted-foreground">— {ov.reason}</span>}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:bg-destructive/10 h-8 w-8"
                    onClick={() => deleteOverride.mutate(ov.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
