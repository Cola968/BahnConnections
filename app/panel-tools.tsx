"use client";

import { useEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { UiIcon } from "./ui-icon";

export type PanelControls = { style:CSSProperties };

export type MobileSheetState = "expanded" | "collapsed" | "closed" | "half";

export const MOBILE_SHEET_HEIGHT_EVENT = "bahnconnections:mobile-sheet-height";

/** Text size is one app-wide setting; panels no longer scale on their own. */
const PANEL_CONTROLS:PanelControls = { style:{ "--panel-scale":1 } as CSSProperties };
export const usePanelControls = ():PanelControls => PANEL_CONTROLS;

export function PanelTools({ label, onClose, mobileState, onMobileStateChange, mobileTitle, mobileSummary, subNavigation, fullTitle, compact = false }: {
  compact?: boolean;
  label: string;
  onClose?: () => void;
  mobileState?: MobileSheetState;
  onMobileStateChange?: (state: MobileSheetState) => void;
  mobileTitle?: string;
  mobileSummary?: string;
  subNavigation?: ReactNode;
  fullTitle?: string;
}) {
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    lastHeight: number;
    minHeight: number;
    maxHeight: number;
    dragged: boolean;
    expandedDuringDrag: boolean;
    panel: HTMLElement;
    shell: HTMLElement | null;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const dragFrame = useRef<number | null>(null);
  useEffect(() => () => { if (dragFrame.current !== null) cancelAnimationFrame(dragFrame.current); }, []);

  function selectSize(state: MobileSheetState) {
    const panel = toolsRef.current?.closest<HTMLElement>(".mobile-sheet-panel");
    panel?.style.removeProperty("--mobile-sheet-height");
    window.dispatchEvent(new CustomEvent(MOBILE_SHEET_HEIGHT_EVENT, { detail:{ height:null } }));
    onMobileStateChange?.(state);
  }
  const toolsRef = useRef<HTMLDivElement>(null);

  function announceSheetHeight(height: number) {
    window.dispatchEvent(new CustomEvent(MOBILE_SHEET_HEIGHT_EVENT, { detail:{ height:Math.round(height) } }));
  }

  function startMobileDrag(event: ReactPointerEvent<HTMLElement>) {
    if (!window.matchMedia('(max-width:1023px)').matches || !onMobileStateChange || !mobileState || mobileState === "closed" || event.button !== 0) return;
    const panel = event.currentTarget.closest<HTMLElement>(".mobile-sheet-panel");
    if (!panel) return;
    suppressClickRef.current = false;
    const shell = panel.closest<HTMLElement>(".app-shell");
    const headerHeight = shell?.querySelector<HTMLElement>(".topbar")?.getBoundingClientRect().height ?? 0;
    const navigationHeight = shell?.querySelector<HTMLElement>(".mobile-navigation")?.getBoundingClientRect().height ?? 0;
    const startHeight = panel.getBoundingClientRect().height;
    dragRef.current = {
      pointerId:event.pointerId,
      startY:event.clientY,
      startHeight,
      lastHeight:startHeight,
      minHeight:100,
      maxHeight:Math.max(100, (window.visualViewport?.height ?? window.innerHeight) - headerHeight - navigationHeight),
      dragged:false,
      expandedDuringDrag:false,
      panel,
      shell,
    };
    panel.dataset.sheetDragging = "true";
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveMobileDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rawDelta = event.clientY - drag.startY;
    const nextHeight = Math.max(drag.minHeight, Math.min(drag.maxHeight, drag.startHeight - rawDelta));
    drag.lastHeight = nextHeight;
    if (Math.abs(rawDelta) > 4) {
      drag.dragged = true;
      suppressClickRef.current = true;
    }
    if (dragFrame.current === null) dragFrame.current = requestAnimationFrame(() => {
      dragFrame.current = null;
      drag.panel.style.setProperty("--mobile-sheet-height", `${drag.lastHeight}px`);
      drag.shell?.style.setProperty("--mobile-sheet-visible-height", `${drag.lastHeight}px`);
    });
    if (mobileState === "collapsed" && nextHeight > 116 && !drag.expandedDuringDrag && onMobileStateChange) {
      drag.expandedDuringDrag = true;
      onMobileStateChange("expanded");
    }
  }

  function finishMobileDrag(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !onMobileStateChange || !mobileState) return;
    if (dragFrame.current !== null) { cancelAnimationFrame(dragFrame.current); dragFrame.current = null; }
    // Persist the final pointer position even if the animation frame was cancelled.
    drag.panel.style.setProperty("--mobile-sheet-height", `${drag.lastHeight}px`);
    const nextState: MobileSheetState = drag.lastHeight <= 100 ? "collapsed" : drag.lastHeight >= drag.maxHeight - 10 ? "expanded" : "half";
    if (drag.dragged) event.preventDefault();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (drag.dragged) {
      announceSheetHeight(drag.lastHeight);
      onMobileStateChange(nextState);
    }
    window.requestAnimationFrame(() => {
      drag.panel.removeAttribute("data-sheet-dragging");
      drag.panel.style.removeProperty("--mobile-sheet-height");
      drag.shell?.style.removeProperty("--mobile-sheet-visible-height");
    });
    dragRef.current = null;
  }

  if (compact) return <div className="planner-panel-header" ref={toolsRef}
    onPointerDown={event => { if (!(event.target instanceof Element && event.target.closest('button,details'))) startMobileDrag(event); }}
    onPointerMove={moveMobileDrag} onPointerUp={finishMobileDrag} onPointerCancel={finishMobileDrag}>
    <h1>{label}</h1>
    <div className="planner-header-actions">
      <button type="button" className="planner-expand" aria-label={`${label} ${mobileState === "collapsed" ? "vergrößern" : "minimieren"}`} onClick={() => selectSize(mobileState === "collapsed" ? "expanded" : "collapsed")}><UiIcon name="chevron" /></button>
      <button type="button" onClick={onClose} aria-label={`${label} schließen`}><UiIcon name="close" /></button>
    </div>
  </div>;

  return (
    <div className={`panel-tools${subNavigation ? " station-sheet-header" : ""}`} ref={toolsRef}
      onPointerDown={(event) => { if (!(event.target instanceof Element && event.target.closest('button'))) startMobileDrag(event); }}
      onPointerMove={moveMobileDrag} onPointerUp={finishMobileDrag} onPointerCancel={finishMobileDrag}>
      <span className="panel-drag-label" title="Feste Detailspalte"><i />{mobileTitle ?? label}</span>
      {mobileState && onMobileStateChange && <button
        type="button"
        className="mobile-sheet-summary"
        onPointerDown={startMobileDrag}
        onPointerMove={moveMobileDrag}
        onPointerUp={finishMobileDrag}
        onPointerCancel={finishMobileDrag}
        onClick={() => {
          if (suppressClickRef.current) { suppressClickRef.current = false; return; }
          selectSize(mobileState === "collapsed" ? "half" : mobileState === "half" ? "expanded" : "collapsed");
        }}
        aria-expanded={mobileState !== "collapsed" && mobileState !== "closed"}
        aria-label={`${fullTitle ?? mobileTitle ?? label} ${mobileState === "expanded" ? "minimieren" : "vergrößern"}`}
        title="Stufenlos hoch- oder runterschieben"
      ><i aria-hidden="true" /><span><b title={fullTitle}>{mobileTitle ?? label}</b>{mobileSummary && <small>{mobileSummary}</small>}</span><em aria-hidden="true">{mobileState === "expanded" ? "⌄" : "⌃"}</em></button>}
      <div className="desktop-panel-actions">
        {onClose && <button type="button" onClick={(event) => { event.stopPropagation(); onClose(); }} aria-label={`${label} schließen`}><UiIcon name="close" /></button>}
      </div>
      {mobileState && onMobileStateChange && <div className="mobile-sheet-actions">
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); selectSize(mobileState === "collapsed" ? "half" : "collapsed"); }} aria-label={`${label} ${mobileState === "collapsed" ? "vergrößern" : "minimieren"}`}><UiIcon name="chevron" style={mobileState === "collapsed" ? { transform:"rotate(180deg)" } : undefined} /></button>
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); if (onClose) onClose(); else onMobileStateChange("closed"); }} aria-label={`${label} schließen`}><UiIcon name="close" /></button>
      </div>}
      {subNavigation}
    </div>
  );
}
