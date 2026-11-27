/**
 * React component.
 *
 *   <PixelMath tex="\\delta(q,a)=(q',b,R)" />
 *   <PixelMath tex="\\sum_{i=1}^n i" display scale={4} />
 */
import { createElement, useMemo } from "react"
import { toHtml, type Options } from "./index.ts"

export interface PixelMathProps extends Options {
  tex: string
  className?: string
}

export function PixelMath({ tex, display, scale, macros, className }: PixelMathProps) {
  const html = useMemo(() => toHtml(tex, { display, scale, macros }), [tex, display, scale, macros])
  return createElement(display ? "div" : "span", { className, dangerouslySetInnerHTML: { __html: html } })
}

export default PixelMath
