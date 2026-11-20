import React, { ElementType, ReactNode } from "react";
import { STYLE_INTERNAL } from "@/lib/constants/constantStyle";

type ButtonVariant = keyof typeof STYLE_INTERNAL;

interface ButtonGenericProps<E extends ElementType> {
  as?: E;
  variant?: ButtonVariant;
  className?: string;
  children: ReactNode;
  disabled?: boolean;
}

type Props<E extends ElementType> = ButtonGenericProps<E> &
  Omit<React.ComponentPropsWithoutRef<E>, keyof ButtonGenericProps<E>>;

export const ButtonGeneric = <E extends ElementType = "button">({
  as,
  variant = "primary",
  className = "",
  children,
  disabled = false,
  ...props
}: Props<E>) => {
  const Tag = as || "button";

  const combinedClasses = `
    ${STYLE_INTERNAL[variant as ButtonVariant] || ""} 
    ${className}
    ${disabled ? "transition-opacity opacity-50 cursor-not-allowed pointer-events-none " : ""}
  `
    .trim()
    .replace(/\s+/g, " ");

  return (
    <Tag
      className={combinedClasses}
      disabled={Tag === "button" ? disabled : undefined}
      onClick={(e: React.MouseEvent) => {
        if (disabled) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        props.onClick?.(e);
      }}
      {...props}
    >
      {children}
    </Tag>
  );
};

export default ButtonGeneric;
