// Attribute vocabulary, not a list of supported brands or product categories.
const units: Record<string, { axis: string; factor: number }> = {
  ml: { axis: 'volume', factor: 1 },
  l: { axis: 'volume', factor: 1000 },
  g: { axis: 'weight', factor: 1 },
  kg: { axis: 'weight', factor: 1000 },
  mm: { axis: 'length', factor: 1 },
  cm: { axis: 'length', factor: 10 },
  mb: { axis: 'memory', factor: 1 },
  gb: { axis: 'memory', factor: 1024 },
  mah: { axis: 'battery', factor: 1 },
  w: { axis: 'power', factor: 1 },
  v: { axis: 'voltage', factor: 1 },
  hz: { axis: 'frequency', factor: 1 },
};
export function productSpecifications(title: string): Map<string, number[]> {
  const values = new Map<string, number[]>();
  const text = title.normalize('NFKC').toLowerCase();
  for (const match of text.matchAll(
    /(?<![\p{L}\d.,])(\d+(?:[.,]\d+)?)\s*(ml|l|g|kg|mm|cm|mb|gb|mah|w|v|hz)(?!\p{L})/gu,
  )) {
    const unit = units[match[2]];
    const value = Number(match[1].replace(',', '.')) * unit.factor;
    if (Number.isFinite(value) && value > 0)
      values.set(unit.axis, [
        ...new Set([...(values.get(unit.axis) ?? []), value]),
      ]);
  }
  return values;
}
export function clothingSizes(title: string): string[] {
  const text = title.normalize('NFKC').toLowerCase();
  return [
    ...new Set(
      [
        ...text.matchAll(
          /\b(?:size|cỡ|co)\s*[:：]?\s*(xxs|xs|xxxl|xxl|xl|s|m|l|\d{2,3})(?![\p{L}\d])/gu,
        ),
      ].map((match) => match[1]),
    ),
  ];
}
export function specificationKey(title: string): string[] {
  return [...productSpecifications(title)].flatMap(([axis, values]) =>
    values.map((value) => `${axis}:${value}`),
  );
}
