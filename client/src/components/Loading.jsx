export default function Loading({
  label = 'Loading...',
  sublabel = '',
  fullScreen = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2.5 text-center ${
        fullScreen ? 'min-h-[60vh]' : 'py-10'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="h-6 w-6 rounded-full border-2 border-[#E5E5E3] border-t-[#2383E2] animate-spin" />
      <p className="text-sm font-medium text-[#191918]">{label}</p>
      {sublabel && <p className="text-xs text-[#5F5E5B]">{sublabel}</p>}
    </div>
  );
}
