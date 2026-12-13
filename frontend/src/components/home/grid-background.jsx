const MASKS = {
  none: undefined,
  circle: "radial-gradient(ellipse at center, #000 5%, transparent 65%)",
  "half-top":
    "radial-gradient(ellipse 70% 100% at top, #000 5%, transparent 75%)",
  "half-bottom":
    "radial-gradient(ellipse 70% 100% at bottom, #000 5%, transparent 75%)",
  "half-left":
    "radial-gradient(ellipse 100% 70% at left, #000 5%, transparent 75%)",
  "half-right":
    "radial-gradient(ellipse 100% 70% at right, #000 5%, transparent 75%)",
  "linear-top": "linear-gradient(to bottom, #000, transparent 70%)",
  "linear-bottom": "linear-gradient(to top, #000, transparent 70%)",
  "linear-left": "linear-gradient(to right, #000, transparent 70%)",
  "linear-right": "linear-gradient(to left, #000, transparent 70%)",
};
export default function GridBackground({
  as: Tag = "section",
  fade = "none",
  dotStyle = "ring",
  cell = 40,
  dot = 2,
  opacity = "var(--grid-opacity)",
  lineColor = "var(--secondary, #d4d4d8)",
  dotColor = "var(--secondary, #a1a1aa)",
  background = "var(--landing, transparent)",
  style,
  children,
  ...rest
}) {
  const line = 1;
  const dash = 4;
  const period = 8;

  const circle =
    dotStyle === "ring"
      ? `radial-gradient(circle, ${background} ${dot - 2.5}px, ${dotColor} ${dot - 2}px ${dot}px, transparent ${dot + 0.5}px)`
      : `radial-gradient(circle, ${dotColor} ${dot}px, transparent ${dot + 0.5}px)`;

  const grid = {
    position: "absolute",
    inset: 0,
    zIndex: -1,
    pointerEvents: "none",
    opacity,
    backgroundImage: [
      circle,
      `conic-gradient(from 270deg at ${dash}px ${line}px, ${lineColor} 90deg, transparent 0)`,
      `conic-gradient(from 270deg at ${line}px ${dash}px, ${lineColor} 90deg, transparent 0)`,
    ].join(", "),
    backgroundSize: `${cell}px ${cell}px, ${period}px ${cell}px, ${cell}px ${period}px`,
    backgroundPosition: [
      "50% 0",
      `calc(50% + ${(period - dash) / 2}px) ${(cell - line) / 2}px`,
      `calc(50% + ${(cell - line) / 2}px) ${(cell - dash) / 2}px`,
    ].join(", "),
    maskImage: MASKS[fade],
    WebkitMaskImage: MASKS[fade],
  };

  return (
    <Tag
      {...rest}
      style={{
        position: "relative",
        isolation: "isolate",
        backgroundColor: background,
        ...style,
      }}
    >
      <div aria-hidden="true" style={grid} />
      {children}
    </Tag>
  );
}
