"use client";

export default function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5">
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 rounded-full border-2 border-slate-700" />
        <div className="absolute inset-0 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
      </div>
      <div className="text-center">
        <p className="text-gray-300 text-lg">Analyzing portfolio data...</p>
        <p className="text-gray-500 text-sm mt-2">
          Claude is writing and executing analysis code
        </p>
      </div>
    </div>
  );
}
