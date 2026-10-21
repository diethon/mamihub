/** Crop the transparent canvas while keeping the original brand assets intact. */
export function BrandLogo({ stacked = false, className }: { stacked?: boolean; className?: string }) {
  return (
    <svg
      viewBox={stacked ? "370 300 1300 1400" : "110 700 1780 530"}
      role="img"
      aria-label="MamiHub"
      className={className}
    >
      <image href={`/assets/images/LOGO MAMIHUB-${stacked ? "01" : "04"}.webp`} width="2000" height="2000" />
    </svg>
  );
}
