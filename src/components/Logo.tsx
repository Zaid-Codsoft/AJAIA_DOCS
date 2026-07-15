interface LogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
}

/**
 * Ajaia Docs brand mark. A gradient rounded square with a feather/quill glyph —
 * a nod to both the roseate spoonbill (genus Ajaia) and writing.
 */
export default function Logo({
  size = 32,
  withWordmark = false,
  className = "",
  wordmarkClassName = "",
}: LogoProps) {
  const gradId = "ajaia-logo-grad";
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4f46e5" />
            <stop offset="0.55" stopColor="#7c3aed" />
            <stop offset="1" stopColor="#db2777" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="11" fill={`url(#${gradId})`} />
        {/* feather / quill */}
        <path
          d="M27.5 12.5c0 7-4.6 12.2-11.4 13.9-.5.13-.7.2-1 .5l-2.1 2.1a1 1 0 01-1.5-1.4l2-2.1c.3-.3.4-.5.5-1C15.7 17.1 20.8 12.5 27.5 12.5z"
          fill="#fff"
          fillOpacity="0.96"
        />
        <path
          d="M24.5 15.5c-3.6 1.1-6.4 3.9-7.7 7.6"
          stroke="#7c3aed"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      {withWordmark && (
        <span className={`text-[1.05rem] font-semibold tracking-tight text-slate-900 ${wordmarkClassName}`}>
          Ajaia<span className="text-brand-600"> Docs</span>
        </span>
      )}
    </span>
  );
}
