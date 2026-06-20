interface LoadingProps {
  rows?: number;
  className?: string;
}

export default function Loading({ rows = 3, className = '' }: LoadingProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse bg-gov-light/30 rounded-xl h-24"
          style={{ animationDelay: `${i * 100}ms` }}
        />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="animate-pulse bg-gov-light/30 rounded-xl p-4 space-y-3">
      <div className="flex justify-between">
        <div className="h-6 w-20 bg-gov-light/50 rounded" />
        <div className="h-5 w-16 bg-gov-light/50 rounded-full" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-full bg-gov-light/50 rounded" />
        <div className="h-4 w-3/4 bg-gov-light/50 rounded" />
        <div className="h-4 w-1/2 bg-gov-light/50 rounded" />
      </div>
    </div>
  );
}

export function LoadingSpinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="flex justify-center items-center">
      <div
        className={`${sizes[size]} border-2 border-gov-light/30 border-t-gov-glow rounded-full animate-spin`}
      />
    </div>
  );
}
