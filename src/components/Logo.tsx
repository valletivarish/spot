/** The Spot pin. Sized by its class (size-8, size-24...); the pin is always half the circle. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-rose text-white ${className}`}>
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="size-1/2">
        <path d="M12 2C8 2 5 5 5 9c0 5.2 7 11 7 11s7-5.8 7-11c0-4-3-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
      </svg>
    </span>
  );
}

/** The pin with circles spreading out from it: Spot looking around where you are. */
export function LogoPulse({ className = "size-24", still = false }: { className?: string; still?: boolean }) {
  return (
    <span className={`relative grid place-items-center ${className}`}>
      {!still && [0, 1, 2].map((i) => <span key={i} aria-hidden className="logo-ring absolute inset-0 rounded-full border-2 border-rose" style={{ animationDelay: `${0.35 + i * 0.7}s` }} />)}
      <LogoMark className="logo-drop relative size-full" />
    </span>
  );
}
