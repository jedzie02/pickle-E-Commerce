import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#0E1014] text-white hover:bg-[#1E232D]",
        volt: "bg-[#D4F82A] text-[#0E1014] hover:bg-[#C3E81A] font-bold",
        destructive: "bg-red-600 text-white hover:bg-red-700",
        outline:
          "border border-[#E5E7EB] bg-white text-[#0E1014] hover:bg-[#F4F5F6] hover:border-[#0E1014]/30",
        secondary: "bg-[#F4F5F6] text-[#0E1014] hover:bg-[#E5E7EB]",
        ghost: "hover:bg-[#F4F5F6] text-[#0E1014]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        "icon-sm": "h-8 w-8 rounded-md p-0",
        lg: "h-11 rounded-lg px-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
