import { h, type FunctionalComponent } from 'vue'

/** Single SVG child node: tag name + attribute map */
export type IconNode = [tag: string, attrs: Record<string, string | number>]

/** Public props accepted by stroke / fill icon components */
export type IconProps = {
  size?: number | string
  strokeWidth?: number | string
  class?: string
}

function toPx(value: number | string | undefined, fallback: number): string | number {
  if (value === undefined || value === null || value === '') return fallback
  return value
}

/**
 * Stroke-based icon factory (Lucide-style outline glyphs).
 * Defaults: viewBox 0 0 24 24, size 14, strokeWidth 2, fill none, stroke currentColor.
 */
export function createStrokeIcon(
  nodes: IconNode[],
  defaults?: { size?: number; strokeWidth?: number; viewBox?: string },
): FunctionalComponent<IconProps> {
  const defaultSize = defaults?.size ?? 14
  const defaultStrokeWidth = defaults?.strokeWidth ?? 2
  const viewBox = defaults?.viewBox ?? '0 0 24 24'

  const Icon: FunctionalComponent<IconProps> = (props) => {
    const size = toPx(props.size, defaultSize)
    const strokeWidth = toPx(props.strokeWidth, defaultStrokeWidth)
    return h(
      'svg',
      {
        viewBox,
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': strokeWidth,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
        class: props.class,
      },
      nodes.map(([tag, attrs]) => h(tag, attrs)),
    )
  }

  Icon.props = {
    size: { type: [Number, String], required: false },
    strokeWidth: { type: [Number, String], required: false },
    class: { type: String, required: false },
  }
  Icon.displayName = 'StrokeIcon'
  return Icon
}

/**
 * Fill-based icon factory (iconfont / solid glyphs).
 * Defaults: size 14, fill currentColor, no stroke.
 */
export function createFillIcon(
  viewBox: string,
  nodes: IconNode[],
  defaults?: { size?: number },
): FunctionalComponent<IconProps> {
  const defaultSize = defaults?.size ?? 14

  const Icon: FunctionalComponent<IconProps> = (props) => {
    const size = toPx(props.size, defaultSize)
    return h(
      'svg',
      {
        viewBox,
        width: size,
        height: size,
        fill: 'currentColor',
        'aria-hidden': 'true',
        class: props.class,
      },
      nodes.map(([tag, attrs]) => h(tag, attrs)),
    )
  }

  Icon.props = {
    size: { type: [Number, String], required: false },
    strokeWidth: { type: [Number, String], required: false },
    class: { type: String, required: false },
  }
  Icon.displayName = 'FillIcon'
  return Icon
}
