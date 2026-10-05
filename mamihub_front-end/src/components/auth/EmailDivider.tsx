export function EmailDivider() {
  return (
    <div className="my-6 flex items-center gap-4" aria-hidden="true">
      <div className="h-px flex-1 bg-border" />
      <span className="text-xs text-on-surface-variant">hoặc bằng email</span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}
