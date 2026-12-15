export default function Logo({ size = 28, compactOnMobile = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="9" fill="#2B2D26" />
        <path
          d="M16 6.5V16.5L21.5 21"
          stroke="#FAF8F5"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="23.5" r="2.3" fill="#FFF3C4" />
      </svg>
      <span
        className={`text-[18px] font-bold tracking-tight text-ink ${
          compactOnMobile ? 'hidden sm:inline' : ''
        }`}
      >
        Pendlo
      </span>
    </div>
  );
}
