import { useLayoutEffect, type RefObject } from "react";

/**
 * Locks body scroll to prevent background scrolling.
 * Optionally redirects wheel/keyboard events to the content element (for modal overlays).
 * @param contentRef - Ref to the scrollable content element
 * @param enabled - When false, does nothing (default: true)
 * @param redirectEvents - When true, redirects wheel/keydown to content (default: true)
 */
export function useScrollLock(
  contentRef: RefObject<HTMLElement | null>,
  enabled = true,
  redirectEvents = true
) {
  useLayoutEffect(() => {
    if (!enabled) return;

    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    const prevPad = document.body.style.paddingRight;
    const scrollW = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (scrollW > 0) document.body.style.paddingRight = `${scrollW}px`;

    if (!redirectEvents) {
      return () => {
        document.body.style.overflow = prevBody;
        document.documentElement.style.overflow = prevHtml;
        document.body.style.paddingRight = prevPad;
      };
    }

    const onWheel = (e: WheelEvent) => {
      const el = contentRef.current;
      if (!el) return;
      const target = e.target as HTMLElement;
      let node: HTMLElement | null = target;
      while (node && node !== el) {
        if (node.scrollHeight > node.clientHeight + 2) return;
        node = node.parentElement;
      }
      e.preventDefault();
      el.scrollTop += e.deltaY;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const el = contentRef.current;
      if (!el) return;
      const scrollable = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"];
      if (scrollable.includes(e.key)) {
        e.preventDefault();
        const step = e.key === "ArrowUp" ? -40 : e.key === "ArrowDown" ? 40
          : e.key === "PageUp" ? -el.clientHeight : e.key === "PageDown" ? el.clientHeight
          : e.key === "Home" ? -el.scrollHeight : el.scrollHeight;
        el.scrollTop += step;
      }
    };

    document.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      document.body.style.paddingRight = prevPad;
      document.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [enabled]);
}
