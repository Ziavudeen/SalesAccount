import { Slot } from "radix-ui";
import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

// Tooltips are white panels with the shadow (spec 2.9). One tooltip at a time
// is drawn for the whole app. A tooltip component per button cost about as
// much as the rest of a table's rows put together with the large data set
// (PERF-1), so a plain-text tooltip is only an attribute, `{...tip("Edit")}`,
// which the provider's listeners read. `Tip` is for tooltips with more than
// text in them.

type Side = "top" | "bottom";
type Shown = { label: ReactNode; anchor: HTMLElement; side: Side };
type Tips = {
  show: (label: ReactNode, anchor: HTMLElement, side: Side, now: boolean) => void;
  hide: (anchor: HTMLElement) => void;
};

const TipsContext = createContext<Tips | null>(null);

/** After one tooltip closes, the next opens without the delay for this long. */
const SKIP_DELAY = 300;
const GAP = 6;
const EDGE = 4;

export function TooltipProvider({ delayDuration = 300, children }: { delayDuration?: number; children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const target = useRef<HTMLElement | null>(null);
  const isShown = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const closedAt = useRef(-Infinity);
  const id = useId();

  const tips = useMemo<Tips>(() => {
    const close = () => {
      window.clearTimeout(timer.current);
      target.current = null;
      if (isShown.current) closedAt.current = performance.now();
      isShown.current = false;
      setShown(null);
    };
    return {
      show(label, anchor, side, now) {
        window.clearTimeout(timer.current);
        target.current = anchor;
        const open = () => {
          isShown.current = true;
          setShown({ label, anchor, side });
        };
        if (now || isShown.current || performance.now() - closedAt.current < SKIP_DELAY) open();
        else timer.current = window.setTimeout(open, delayDuration);
      },
      hide(anchor) {
        if (target.current === anchor) close();
      },
    };
  }, [delayDuration]);

  // Plain-text tooltips: hover and focus on any element with `data-tip`.
  useEffect(() => {
    const anchorOf = (node: EventTarget | null) => (node instanceof Element ? node.closest<HTMLElement>("[data-tip]") : null);
    const show = (anchor: HTMLElement, now: boolean) =>
      tips.show(anchor.dataset.tip, anchor, anchor.dataset.tipSide === "bottom" ? "bottom" : "top", now);
    const onOver = (event: globalThis.PointerEvent) => {
      // A button that went away while its tooltip showed, such as a deleted row's.
      if (target.current && !target.current.isConnected) tips.hide(target.current);
      const anchor = anchorOf(event.target);
      // Only on coming in from outside, like pointerenter.
      if (anchor && event.pointerType !== "touch" && !anchor.contains(event.relatedTarget as Node | null)) show(anchor, false);
    };
    const onOut = (event: globalThis.PointerEvent) => {
      const anchor = anchorOf(event.target);
      if (anchor && !anchor.contains(event.relatedTarget as Node | null)) tips.hide(anchor);
    };
    const onDown = (event: globalThis.PointerEvent) => {
      const anchor = anchorOf(event.target);
      if (anchor) tips.hide(anchor);
    };
    const onFocusIn = (event: globalThis.FocusEvent) => {
      const anchor = anchorOf(event.target);
      if (anchor && focusVisible(anchor)) show(anchor, true);
    };
    const onFocusOut = (event: globalThis.FocusEvent) => {
      const anchor = anchorOf(event.target);
      if (anchor) tips.hide(anchor);
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [tips]);

  // While one is shown: it describes its button, and Escape or scrolling closes it.
  useEffect(() => {
    if (!shown) return;
    const { anchor } = shown;
    const before = anchor.getAttribute("aria-describedby");
    anchor.setAttribute("aria-describedby", before ? `${before} ${id}` : id);
    const close = () => tips.hide(anchor);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("scroll", close, true);
    document.addEventListener("keydown", onKey);
    return () => {
      if (before === null) anchor.removeAttribute("aria-describedby");
      else anchor.setAttribute("aria-describedby", before);
      window.removeEventListener("scroll", close, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [shown, id, tips]);

  return (
    <TipsContext value={tips}>
      {children}
      {shown && createPortal(<Bubble key={id} id={id} shown={shown} />, document.body)}
    </TipsContext>
  );
}

/** The tooltip itself, over its button, or under it when there's no room above. */
function Bubble({ id, shown }: { id: string; shown: Shown }) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const bubble = ref.current;
    if (!bubble) return;
    const anchor = shown.anchor.getBoundingClientRect();
    const { width, height } = bubble.getBoundingClientRect();
    const above = anchor.top - GAP - height;
    const below = anchor.bottom + GAP;
    const top = shown.side === "top" ? (above >= EDGE ? above : below) : below + height <= window.innerHeight - EDGE ? below : above;
    const left = Math.min(Math.max(anchor.left + anchor.width / 2 - width / 2, EDGE), window.innerWidth - width - EDGE);
    setPlace({ left, top });
  }, [shown]);
  return (
    <div
      ref={ref}
      id={id}
      role="tooltip"
      className="pointer-events-none fixed z-50 max-w-[300px] animate-fade-in rounded-[8px] bg-panel px-2.5 py-1.5 text-[12px] font-medium text-ink shadow-lift"
      style={place ? { left: place.left, top: place.top } : { left: 0, top: 0, visibility: "hidden" }}
    >
      {shown.label}
    </div>
  );
}

function focusVisible(element: HTMLElement): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * A plain-text tooltip, as props for the element it's on:
 * <Button {...tip("Edit")} …/>. Like `Tip`, it shows after a short hover, or
 * at once on keyboard focus, and not for touch.
 */
export function tip(label: string, side: Side = "top"): { "data-tip": string; "data-tip-side"?: Side } {
  return side === "top" ? { "data-tip": label } : { "data-tip": label, "data-tip-side": side };
}

/**
 * A tooltip with more than text in it, on one element:
 * <Tip label={<b>…</b>}><span …/></Tip>. It shows after a short hover, or at
 * once on keyboard focus, and not for touch.
 */
export function Tip({ label, children, side = "top" }: { label: ReactNode; children: ReactNode; side?: Side }) {
  const tips = useContext(TipsContext);
  const element = useRef<HTMLElement | null>(null);
  useEffect(
    () => () => {
      if (element.current) tips?.hide(element.current);
    },
    [tips],
  );
  if (!tips) return children;
  return (
    <Slot.Root
      ref={element}
      onPointerEnter={(event: PointerEvent<HTMLElement>) => event.pointerType !== "touch" && tips.show(label, event.currentTarget, side, false)}
      onPointerLeave={(event: PointerEvent<HTMLElement>) => tips.hide(event.currentTarget)}
      onPointerDown={(event: PointerEvent<HTMLElement>) => tips.hide(event.currentTarget)}
      onFocus={(event: FocusEvent<HTMLElement>) => focusVisible(event.currentTarget) && tips.show(label, event.currentTarget, side, true)}
      onBlur={(event: FocusEvent<HTMLElement>) => tips.hide(event.currentTarget)}
    >
      {children}
    </Slot.Root>
  );
}
