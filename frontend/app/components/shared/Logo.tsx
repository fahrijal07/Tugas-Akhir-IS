export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="9" fill="#4f46e5" />
      <rect x="8" y="15" width="4.5" height="9" rx="1.6" fill="#fff" />
      <rect x="13.8" y="8" width="4.5" height="16" rx="1.6" fill="#3ddc97" />
      <rect x="19.6" y="12" width="4.5" height="12" rx="1.6" fill="#ffcf3f" />
    </svg>
  );
}
