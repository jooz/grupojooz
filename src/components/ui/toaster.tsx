"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-surface-charcoal group-[.toaster]:text-on-surface group-[.toaster]:border-border-muted group-[.toaster]:shadow-xl",
          description: "group-[.toast]:text-on-surface-variant",
          actionButton:
            "group-[.toast]:bg-primary-royal group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:bg-surface-container-high group-[.toast]:text-on-surface-variant",
          success: "group-[.toaster]:border-green-500/30",
          error: "group-[.toaster]:border-error/30",
          info: "group-[.toaster]:border-accent-tech-blue/30",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
