export function IssueFlowLogo({ size = 'md' }) {
  const boxClass = size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-9 w-9 rounded-lg';
  const svgSize = size === 'lg' ? 22 : 20;

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-[#5146E5] text-white shadow-xs ${boxClass}`}
      aria-hidden="true"
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Three clean workflow tracks representing issue flow & collaboration */}
        <rect x="3.5" y="5" width="7" height="14" rx="2" fill="currentColor" fillOpacity="0.92" />
        <rect x="13.5" y="5" width="7" height="8" rx="2" fill="currentColor" fillOpacity="0.92" />
        <circle cx="17" cy="16.5" r="2.5" fill="#14B8A6" />
      </svg>
    </div>
  );
}
