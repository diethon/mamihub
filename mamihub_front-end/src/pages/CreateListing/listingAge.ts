// Matches the existing API's ageMin/ageMax bounds; persisted values are always months.
export const MAX_RECOMMENDED_AGE_MONTHS = 216;
export const RECOMMENDED_AGE_PRESETS = [
  { min: 0, max: 3, label: '0–3 tháng' },
  { min: 3, max: 6, label: '3–6 tháng' },
  { min: 6, max: 12, label: '6–12 tháng' },
  { min: 12, max: 24, label: '1–2 tuổi' },
  { min: 24, max: 36, label: '2–3 tuổi' },
  { min: 36, max: 72, label: '3–6 tuổi' },
  { min: 72, max: 144, label: '6–12 tuổi' },
  { min: 144, max: 216, label: '12–18 tuổi' },
] as const;
export function formatRecommendedAgeRange(min: number, max: number): string {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || min > max || max > MAX_RECOMMENDED_AGE_MONTHS) return 'Chưa xác định độ tuổi';
  const years = min >= 12 && min % 12 === 0 && max % 12 === 0;
  const lower = years ? min / 12 : min;
  const upper = years ? max / 12 : max;
  return `${lower === upper ? lower : `${lower}–${upper}`} ${years ? 'tuổi' : 'tháng'}`;
}
