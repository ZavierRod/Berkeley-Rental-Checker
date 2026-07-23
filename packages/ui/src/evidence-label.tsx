import type { HTMLAttributes, ReactNode } from "react";

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

const toneClasses = {
  calculation: "border-violet-300 bg-violet-50 text-violet-900",
  confidence: "border-sky-300 bg-sky-50 text-sky-900",
  official: "border-blue-300 bg-blue-50 text-blue-950",
  owner: "border-amber-300 bg-amber-50 text-amber-950",
  possible: "border-dashed border-fuchsia-400 bg-fuchsia-50 text-fuchsia-950",
  scope: "border-stone-300 bg-stone-100 text-stone-800",
  status: "border-emerald-300 bg-emerald-50 text-emerald-950",
  tenant: "border-teal-300 bg-teal-50 text-teal-950"
} as const;

export type EvidenceTone = keyof typeof toneClasses;

export interface EvidenceLabelProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone: EvidenceTone;
}

export function EvidenceLabel({
  children,
  className,
  tone,
  ...props
}: EvidenceLabelProps) {
  return (
    <span
      className={twMerge(
        clsx(
          "inline-flex min-h-7 items-center rounded-full border px-2.5 py-1 text-[0.68rem] font-bold uppercase leading-none tracking-[0.12em]",
          toneClasses[tone],
          className
        )
      )}
      data-evidence-tone={tone}
      {...props}
    >
      {children}
    </span>
  );
}
