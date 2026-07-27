import type { ReactNode } from "react"

import { COURT, courtToSvg } from "@/lib/shots/coords"

const { width: W, length: L, basketFromBaseline: B } = COURT

/** FIBA: 6.75m from basket center; corner line 0.90m from sideline. */
const THREE_R = 675
const CORNER_INSET = 90
const CORNER_X = W / 2 - CORNER_INSET // 660 cm from center in court abs terms

function threePointPath(): string {
  const cornerY = Math.sqrt(THREE_R * THREE_R - CORNER_X * CORNER_X)
  const leftBottom = courtToSvg(-CORNER_X, -B)
  const leftArc = courtToSvg(-CORNER_X, cornerY)
  const rightBottom = courtToSvg(CORNER_X, -B)

  const startAngle = Math.atan2(cornerY, -CORNER_X)
  const endAngle = Math.atan2(cornerY, CORNER_X)
  const steps = 40
  const arcParts: string[] = []
  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const angle = startAngle + t * (endAngle - startAngle)
    const { sx, sy } = courtToSvg(THREE_R * Math.cos(angle), THREE_R * Math.sin(angle))
    arcParts.push(`L ${sx} ${sy}`)
  }

  return [
    `M ${leftBottom.sx} ${leftBottom.sy}`,
    `L ${leftArc.sx} ${leftArc.sy}`,
    ...arcParts,
    `L ${rightBottom.sx} ${rightBottom.sy}`,
  ].join(" ")
}

/** FIBA half-court outlines in SVG space (cm). Basket near bottom. */
export function CourtSvg({ children }: { children?: ReactNode }) {
  const baseline = L
  const basketY = L - B
  const paintW = 490
  const paintD = 580
  const paintLeft = (W - paintW) / 2
  const ftY = baseline - paintD

  return (
    <svg
      viewBox={`0 0 ${W} ${L}`}
      className="h-auto w-full max-w-lg text-muted-foreground"
      role="img"
      aria-label="Basketball half-court shot chart"
    >
      <rect
        x={0}
        y={0}
        width={W}
        height={L}
        className="fill-muted/40 stroke-border"
        strokeWidth={8}
      />
      <rect
        x={paintLeft}
        y={ftY}
        width={paintW}
        height={paintD}
        className="fill-none stroke-current"
        strokeWidth={6}
        opacity={0.55}
      />
      <circle
        cx={W / 2}
        cy={ftY}
        r={180}
        className="fill-none stroke-current"
        strokeWidth={6}
        opacity={0.45}
      />
      <path
        d={`M ${W / 2 - 125} ${basketY} A 125 125 0 0 1 ${W / 2 + 125} ${basketY}`}
        className="fill-none stroke-current"
        strokeWidth={5}
        opacity={0.4}
      />
      <path
        d={threePointPath()}
        className="fill-none stroke-current"
        strokeWidth={6}
        opacity={0.5}
      />
      <circle
        cx={W / 2}
        cy={basketY}
        r={22.5}
        className="fill-none stroke-current"
        strokeWidth={5}
        opacity={0.7}
      />
      <line
        x1={W / 2 - 90}
        y1={basketY + 15}
        x2={W / 2 + 90}
        y2={basketY + 15}
        className="stroke-current"
        strokeWidth={5}
        opacity={0.5}
      />
      {children}
    </svg>
  )
}
