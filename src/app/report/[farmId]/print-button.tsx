"use client";
import { Printer } from "lucide-react";

export function PrintButton() {
  return <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-[#143d29] px-4 h-10 text-sm text-white"><Printer className="size-4" />Print / save as PDF</button>;
}
