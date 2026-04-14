"use client";

import { useState, useEffect } from "react";

export default function LoadingState() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  let statusMessage = "Claude is writing and executing analysis code";
  if (elapsed >= 30) {
    statusMessage =
      "Claude may be experiencing high demand \u2014 retrying automatically\u2026";
  } else if (elapsed >= 15) {
    statusMessage = "Still working \u2014 complex analyses can take a moment";
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5">
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 rounded-full border-2 border-slate-700" />
        <div className="absolute inset-0 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
      </div>
      <div className="text-center">
        <p className="text-gray-300 text-lg">Analyzing portfolio data...</p>
        <p className="text-gray-500 text-sm mt-2">{statusMessage}</p>
      </div>
    </div>
  );
}
