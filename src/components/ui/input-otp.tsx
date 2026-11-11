"use client";

import * as React from "react";
import { OTPInput, OTPInputContext } from "input-otp";
import { cn } from "@/lib/utils";

// Tek haneli kutulardan oluşan kod girişi (shadcn InputOTP deseni, input-otp üzerine).
// Arkada tek bir gerçek <input> vardır: yapıştırma, SMS/one-time-code otomatik
// doldurma, şifre yöneticileri ve ekran okuyucular sorunsuz çalışır.

function InputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput> & { containerClassName?: string }) {
  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn("flex items-center gap-1.5 sm:gap-2 has-disabled:opacity-50", containerClassName)}
      className={cn("disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="input-otp-group" className={cn("flex items-center gap-1.5 sm:gap-2", className)} {...props} />;
}

function InputOTPSlot({
  index,
  invalid,
  className,
  ...props
}: React.ComponentProps<"div"> & { index: number; invalid?: boolean }) {
  const ctx = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = ctx?.slots[index] ?? {};

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      className={cn(
        "relative flex h-12 w-10 items-center justify-center rounded-xl border bg-white font-mono text-2xl font-semibold text-slate-900 shadow-sm transition-all sm:h-14 sm:w-12",
        invalid ? "border-red-300 bg-red-50/50" : "border-slate-300",
        isActive && (invalid ? "border-red-500 ring-2 ring-red-500/20" : "z-10 border-blue-500 ring-2 ring-blue-500/25"),
        char && !invalid && "border-slate-400",
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-6 w-px animate-pulse bg-slate-900" />
        </div>
      )}
    </div>
  );
}

function InputOTPSeparator(props: React.ComponentProps<"div">) {
  return (
    <div data-slot="input-otp-separator" role="separator" className="text-slate-300" {...props}>
      <div className="h-0.5 w-3 rounded-full bg-current" />
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
