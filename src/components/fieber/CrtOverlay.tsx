/**
 * FIEBERTRAUM CRT layer: scanlines, flicker, rolling bar, vignette. Pure CSS (see fieber.css), pointer-events none.
 * Also hosts the SVG duotone filter used on the map tiles (#fx-duotone). Static under prefers-reduced-motion.
 */
export function CrtOverlay() {
  return (
    <>
      <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden focusable="false">
        <defs>
          {/* luminance → LUT: dark purple ground, violet buildings, teal parks, deep-blue water, liquid-gold roads */}
          <filter id="fx-duotone" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values=".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0" />
            <feComponentTransfer>
              <feFuncR type="table" tableValues="0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.030 0.050 0.190 0.190 0.060 0.070 0.070 0.080 0.550 1.000" />
              <feFuncG type="table" tableValues="0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.015 0.120 0.100 0.100 0.170 0.040 0.040 0.045 0.320 0.780" />
              <feFuncB type="table" tableValues="0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.060 0.260 0.300 0.300 0.170 0.120 0.120 0.130 0.080 0.120" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <div className="fx-crt" aria-hidden>
        <div className="fx-crt-lines" />
        <div className="fx-crt-roll" />
        <div className="fx-crt-vignette" />
      </div>
    </>
  )
}
