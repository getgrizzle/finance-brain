export default function SkeletonChart({ height = 320 }: { height?: number }) {
  return (
    <div
      className="rounded-lg bg-[#131313] border border-[#222] animate-pulse"
      style={{ height }}
    >
      <div className="h-5 w-40 bg-[#1e1e1e] rounded m-5" />
      <div className="mx-5 flex items-end gap-3" style={{ height: height - 80 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-[#1e1e1e] rounded-t"
            style={{ height: `${30 + Math.random() * 60}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function SkeletonDonut() {
  return (
    <div className="rounded-lg bg-[#131313] border border-[#222] animate-pulse p-5 flex items-center justify-center h-64">
      <div className="w-40 h-40 rounded-full bg-[#1e1e1e] border-[16px] border-[#161616]" />
    </div>
  );
}

export function ErrorCard({ message }: { message: string }) {
  return (
    <div className="rounded-lg bg-[#131313] border border-red-900/40 p-6 text-red-400 text-sm">
      <p className="font-medium mb-1">Error loading data</p>
      <p className="text-red-500/70 text-xs">{message}</p>
    </div>
  );
}
