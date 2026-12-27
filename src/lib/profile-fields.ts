// Ubah pilihan di HP jadi format yang diterima API
export function toProfileFields(data: { starter: string | null; targetBand: string; dailyGoal: string | null }) {
  return {
    ...(data.starter ? { mascot: data.starter } : {}),
    ...(data.targetBand ? { target_band: Number(data.targetBand) } : {}),
    ...(data.dailyGoal ? { daily_minutes: Number(data.dailyGoal) } : {}),
  };
}
