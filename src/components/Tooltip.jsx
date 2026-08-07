import { useEffect, useId, useRef, useState } from "react";

export const defaultTooltipCloseDistanceMultiplier = 2;

export function distanceFromRectangle(point, rectangle) {
  const horizontalDistance = Math.max(
    rectangle.left - point.x,
    0,
    point.x - rectangle.right,
  );
  const verticalDistance = Math.max(
    rectangle.top - point.y,
    0,
    point.y - rectangle.bottom,
  );

  return Math.hypot(horizontalDistance, verticalDistance);
}

export function isPointerOutsideTooltipRange(
  point,
  rectangle,
  distanceMultiplier = defaultTooltipCloseDistanceMultiplier,
) {
  return (
    distanceFromRectangle(point, rectangle) >
    rectangle.width * distanceMultiplier
  );
}

export function Tooltip({
  children = "?",
  closeDistanceMultiplier = defaultTooltipCloseDistanceMultiplier,
  content,
  triggerLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    function closeWhenPointerMovesAway(event) {
      const trigger = triggerRef.current;
      if (!trigger) return;

      if (
        isPointerOutsideTooltipRange(
          { x: event.clientX, y: event.clientY },
          trigger.getBoundingClientRect(),
          closeDistanceMultiplier,
        )
      ) {
        setIsOpen(false);
      }
    }

    window.addEventListener("pointermove", closeWhenPointerMovesAway);
    return () =>
      window.removeEventListener("pointermove", closeWhenPointerMovesAway);
  }, [closeDistanceMultiplier, isOpen]);

  return (
    <span
      className={`help-tooltip${isOpen ? " open" : ""}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") setIsOpen(false);
      }}
      onPointerEnter={() => setIsOpen(true)}
    >
      <button
        aria-controls={contentId}
        aria-describedby={isOpen ? contentId : undefined}
        aria-expanded={isOpen}
        aria-label={triggerLabel}
        className="help-tooltip-trigger"
        onBlur={() => setIsOpen(false)}
        onClick={() => setIsOpen(true)}
        ref={triggerRef}
        tabIndex={-1}
        type="button"
      >
        {children}
      </button>
      <span className="help-tooltip-popover" id={contentId} role="tooltip">
        {content}
      </span>
    </span>
  );
}
