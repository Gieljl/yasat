import React from "react";

/**
 * Keeps a full-screen dialog in the part of the screen that is not behind the
 * keyboard. An iPhone does not make the page smaller for its keyboard: it
 * covers the bottom and shifts the page, and only visualViewport tells.
 */
export function useVisibleArea(active: boolean): React.CSSProperties | undefined {
  const [area, setArea] = React.useState<React.CSSProperties>();

  React.useEffect(() => {
    const viewport = window.visualViewport;
    if (!active || !viewport) return;
    const update = () => {
      // Zoomed in by hand: leave the page as it is.
      const whole =
        viewport.scale > 1.01 ||
        (viewport.offsetTop < 1 && Math.abs(viewport.height - window.innerHeight) < 1);
      setArea(
        whole ? undefined : { top: viewport.offsetTop, height: viewport.height, bottom: "auto" }
      );
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [active]);

  // The field being typed in may have ended up behind the keyboard.
  const height = area?.height;
  React.useEffect(() => {
    const field = document.activeElement;
    if (height !== undefined && field instanceof HTMLInputElement) {
      field.scrollIntoView?.({ block: "nearest" });
    }
  }, [height]);

  return area;
}
