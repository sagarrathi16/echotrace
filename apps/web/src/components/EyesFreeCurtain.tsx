interface Props {
  onReveal: () => void;
}

/**
 * Eyes-Free Challenge Mode veil (B). The source is hidden visually and removed
 * from the accessibility tree (via `inert` on the editor); the treegrid, sonar,
 * keyboard shortcuts and the polite live region stay fully available.
 */
export function EyesFreeCurtain({ onReveal }: Props) {
  return (
    <div className="curtain" role="region" aria-label="Eyes-Free Challenge Mode veil" data-testid="eyes-free-curtain">
      <p className="curtain-title">Eyes-Free Challenge Mode</p>
      <p>
        Source lines are hidden. Walk the trace tree with the keyboard and listen for the culprit: the sawtooth stutter marks a hotspot.
      </p>
      <button type="button" className="btn" onClick={onReveal}>
        Reveal source and culprit line (B)
      </button>
    </div>
  );
}
