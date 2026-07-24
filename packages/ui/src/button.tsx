import type { ButtonHTMLAttributes } from "react";

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      className={twMerge(
        clsx(
          "inline-flex min-h-11 items-center justify-center rounded-full bg-[#002676] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004AAE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDB515] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
          className
        )
      )}
      type={type}
      {...props}
    />
  );
}
