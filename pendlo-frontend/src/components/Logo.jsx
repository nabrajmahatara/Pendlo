export default function Logo({ size = 28 }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#0F766E" />
        <path
          d="M16 6V16.5L21.5 21.5"
          stroke="#F7F5F2"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="23.5" r="2.2" fill="#99F6E4" />
      </svg>
      <span className="text-[18px] font-bold tracking-tight text-[#1C1917]">
        Pendlo
      </span>
    </div>
  );
}
