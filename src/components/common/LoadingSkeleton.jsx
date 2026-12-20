export function LoadingSkeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-2xl bg-gradient-to-r from-[#FFE7F0] via-[#FFF4F7] to-[#FFE7F0] ${className}`}
      aria-hidden="true"
    />
  );
}

export function PageLoader({ text = 'Opening your Little Care world...' }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-care-bg p-6 text-center">
      <div className="w-16 h-16 rounded-full bg-white shadow-soft flex items-center justify-center animate-bounce border-2 border-care-primary/40">
        <span className="text-2xl" role="img" aria-label="heart">
          💗
        </span>
      </div>
      <p className="mt-4 font-display font-bold text-lg text-care-text">{text}</p>
      <p className="mt-1 text-sm text-care-muted">Bubu takes care. Dudu sends love.</p>
    </div>
  );
}
