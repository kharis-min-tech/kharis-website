"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { getVisibleBookletPages, nextBookletPage, prevBookletPage } from "../fasting";

export interface FastingBookletViewerProps {
  /** Same-origin URL serving the PDF inline (e.g. `/api/fasting-booklet?inline=1`). */
  pdfUrl: string;
  /** Accessible title for the booklet viewer. */
  title: string;
  /** Visual variant matching Kharis main site or KP2 brutalist theme. */
  variant?: "kharis" | "kp2";
}

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2.25;
const ZOOM_STEP = 0.25;
const SPREAD_BREAKPOINT_PX = 860;

function PdfCanvasPage({
  doc,
  pageNumber,
  targetHeight,
  zoom,
  side,
}: {
  doc: PDFDocumentProxy;
  pageNumber: number;
  targetHeight: number;
  zoom: number;
  side: "solo" | "left" | "right";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let renderTask: RenderTask | null = null;
    setRendering(true);

    async function draw() {
      try {
        const page = await doc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const cssScale = (targetHeight / baseViewport.height) * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssViewport = page.getViewport({ scale: cssScale });
        const renderViewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = Math.max(1, Math.floor(renderViewport.width));
        canvas.height = Math.max(1, Math.floor(renderViewport.height));
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        const context = canvas.getContext("2d");
        if (!context) return;

        renderTask = page.render({
          canvas,
          canvasContext: context,
          viewport: renderViewport,
        });
        await renderTask.promise;
        if (!cancelled) setRendering(false);
      } catch (caught) {
        if (
          !cancelled &&
          !(caught instanceof Error && caught.name === "RenderingCancelledException")
        ) {
          setRendering(false);
        }
      }
    }

    void draw();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // Ignore cancel races.
        }
      }
    };
  }, [doc, pageNumber, targetHeight, zoom]);

  return (
    <div
      className="relative shrink-0 bg-white select-none"
      style={{
        boxShadow:
          side === "left"
            ? "inset -14px 0 22px -12px rgba(0, 0, 0, 0.28)"
            : side === "right"
              ? "inset 14px 0 22px -12px rgba(0, 0, 0, 0.28)"
              : "0 18px 40px rgba(0, 0, 0, 0.35)",
      }}
    >
      <canvas ref={canvasRef} className="block bg-white" />
      {rendering ? (
        <div className="pointer-events-none absolute inset-0 animate-pulse bg-neutral-200/60" />
      ) : null}
    </div>
  );
}

export function FastingBookletViewer({
  pdfUrl,
  title,
  variant = "kharis",
}: FastingBookletViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [zoom, setZoom] = useState(1);
  const [isWide, setIsWide] = useState(true);
  const [preferSpread, setPreferSpread] = useState(true);
  const [stageHeight, setStageHeight] = useState(580);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPagePicker, setShowPagePicker] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<"next" | "prev" | null>(null);

  const spreadMode = isWide && preferSpread;
  const visiblePages = getVisibleBookletPages(currentPage, numPages, spreadMode);
  const activePageNumber = visiblePages[0] ?? currentPage;
  const isFirst = visiblePages.length === 0 || visiblePages[0] <= 1;
  const isLast = visiblePages.length === 0 || visiblePages[visiblePages.length - 1] >= numPages;

  // Measure available width & height so pages always fit nicely in the viewport.
  useEffect(() => {
    function measure() {
      const width = containerRef.current?.clientWidth ?? window.innerWidth;
      setIsWide(width >= SPREAD_BREAKPOINT_PX);
      const viewportH = window.innerHeight;
      const computed = Math.max(360, Math.min(680, Math.floor(viewportH * 0.64)));
      setStageHeight(computed);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    function onFullscreenChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Dynamically load pdfjs-dist on the client only.
  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<PDFDocumentProxy>; destroy: () => Promise<void> } | null =
      null;
    setLoading(true);
    setError("");
    setDoc(null);
    setNumPages(0);
    setCurrentPage(1);
    setPageInput("1");

    async function loadPdf() {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();

        loadingTask = pdfjs.getDocument({
          url: pdfUrl,
          withCredentials: false,
        });
        const loadedDoc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setLoading(false);
      } catch (caught) {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not load the fasting booklet preview.",
          );
          setLoading(false);
        }
      }
    }

    void loadPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy().catch(() => undefined);
      }
    };
  }, [pdfUrl]);

  useEffect(() => {
    setPageInput(String(activePageNumber));
  }, [activePageNumber]);

  const goToPage = useCallback(
    (target: number, direction: "next" | "prev" | null = null) => {
      if (numPages <= 0) return;
      const clamped = Math.max(1, Math.min(numPages, Math.floor(target)));
      setFlipDirection(direction);
      setCurrentPage(clamped);
    },
    [numPages],
  );

  const handleNext = useCallback(() => {
    if (isLast) return;
    goToPage(nextBookletPage(currentPage, numPages, spreadMode), "next");
  }, [currentPage, goToPage, isLast, numPages, spreadMode]);

  const handlePrev = useCallback(() => {
    if (isFirst) return;
    goToPage(prevBookletPage(currentPage, numPages, spreadMode), "prev");
  }, [currentPage, goToPage, isFirst, numPages, spreadMode]);

  useEffect(() => {
    if (!flipDirection) return;
    const timer = window.setTimeout(() => setFlipDirection(null), 220);
    return () => window.clearTimeout(timer);
  }, [flipDirection]);

  // Keyboard navigation
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrev();
      } else if (event.key === "Home") {
        event.preventDefault();
        goToPage(1, "prev");
      } else if (event.key === "End" && numPages > 0) {
        event.preventDefault();
        goToPage(numPages, "next");
      } else if (event.key === "Escape") {
        setShowPagePicker(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goToPage, handleNext, handlePrev, numPages]);

  async function toggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy.
    }
  }

  function submitPageInput(event?: React.FormEvent) {
    event?.preventDefault();
    const parsed = Number.parseInt(pageInput, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= numPages) {
      goToPage(parsed, parsed > currentPage ? "next" : "prev");
    } else {
      setPageInput(String(activePageNumber));
    }
  }

  const isKp2 = variant === "kp2";
  const stageBgClass = isKp2
    ? "bg-[#2b2633] border-[3px] border-on-background brutalist-shadow"
    : "bg-[#6e6e73] dark:bg-[#1a1623] border border-[var(--line-strong)]";

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`${title} interactive booklet viewer`}
      className={`relative flex w-full flex-col overflow-hidden ${stageBgClass} ${
        isFullscreen ? "h-screen justify-between" : ""
      }`}
    >
      {/* Booklet Stage */}
      <div className="relative flex w-full flex-1 items-center">
        {/* Left Arrow */}
        {numPages > 1 ? (
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirst}
            aria-label="Previous page"
            className="absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white transition hover:bg-black/60 disabled:pointer-events-none disabled:opacity-25 sm:left-4 sm:h-12 sm:w-12"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        ) : null}

        {/* Right Arrow */}
        {numPages > 1 ? (
          <button
            type="button"
            onClick={handleNext}
            disabled={isLast}
            aria-label="Next page"
            className="absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white transition hover:bg-black/60 disabled:pointer-events-none disabled:opacity-25 sm:right-4 sm:h-12 sm:w-12"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
            </svg>
          </button>
        ) : null}

        <div
          ref={stageRef}
          onTouchStart={(event) => {
            if (zoom > 1.01) return;
            touchStartX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            if (touchStartX.current === null || zoom > 1.01) return;
            const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
            const delta = endX - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(delta) < 42) return;
            if (delta < 0) handleNext();
            else handlePrev();
          }}
          className="flex min-h-[420px] w-full flex-1 items-center justify-center overflow-auto px-14 py-8 sm:px-20 md:py-10"
        >
          {/* Loading / Error / Spread */}
          {loading ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center text-white/90">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/30 border-t-[#ffde59]" />
              <p className="text-sm font-medium">Loading fasting booklet…</p>
            </div>
          ) : error ? (
            <div className="max-w-md rounded-lg border border-white/20 bg-black/40 p-6 text-center text-white">
              <p className="text-sm font-semibold">
                Unable to preview the booklet in this browser.
              </p>
              <p className="mt-1.5 text-xs text-white/75">{error}</p>
              <p className="mt-3 text-xs text-white/75">
                Use the download button below to open the PDF directly.
              </p>
            </div>
          ) : doc && visiblePages.length > 0 ? (
            <div
              className="relative flex items-center justify-center transition-transform duration-200 ease-out"
              style={{
                transform:
                  flipDirection === "next"
                    ? "translateX(-8px)"
                    : flipDirection === "prev"
                      ? "translateX(8px)"
                      : "translateX(0)",
                boxShadow: "0 24px 56px rgba(0, 0, 0, 0.42)",
              }}
            >
              {visiblePages.map((pageNum, idx) => {
                const side: "solo" | "left" | "right" =
                  visiblePages.length === 1 ? "solo" : idx === 0 ? "left" : "right";
                return (
                  <PdfCanvasPage
                    key={pageNum}
                    doc={doc}
                    pageNumber={pageNum}
                    targetHeight={stageHeight}
                    zoom={zoom}
                    side={side}
                  />
                );
              })}
              {/* Center spine divider for two-page spread */}
              {visiblePages.length === 2 ? (
                <div
                  aria-hidden
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-black/25"
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Quick Page Jump Drawer */}
      {showPagePicker && numPages > 0 ? (
        <div className="border-t border-white/15 bg-black/75 px-4 py-3 backdrop-blur-md">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-1.5">
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pageNum) => {
              const active = visiblePages.includes(pageNum);
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => {
                    goToPage(pageNum, pageNum > currentPage ? "next" : "prev");
                    setShowPagePicker(false);
                  }}
                  className={`h-8 min-w-8 rounded px-2 text-xs font-bold transition ${
                    active
                      ? "bg-[#ffde59] text-[#0c0814]"
                      : "bg-white/10 text-white hover:bg-white/25"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Floating Bottom Toolbar */}
      {numPages > 0 ? (
        <div className="flex items-center justify-center px-4 pb-5 pt-1">
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-md border border-black/10 bg-white px-2.5 py-1.5 text-neutral-800 shadow-lg">
            {/* Zoom Out */}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))}
              disabled={zoom <= MIN_ZOOM}
              title="Zoom out"
              aria-label="Zoom out"
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="M21 21l-4.35-4.35M8 11h6" />
              </svg>
            </button>

            {/* Zoom In */}
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))}
              disabled={zoom >= MAX_ZOOM}
              title="Zoom in"
              aria-label="Zoom in"
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
              </svg>
            </button>

            {zoom !== 1 ? (
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Reset zoom"
                className="rounded px-1.5 py-1 text-[11px] font-bold text-neutral-600 hover:bg-neutral-100"
              >
                {Math.round(zoom * 100)}%
              </button>
            ) : null}

            <span className="mx-1 h-4 w-px bg-neutral-200" aria-hidden />

            {/* Page Grid / Jump */}
            <button
              type="button"
              onClick={() => setShowPagePicker((v) => !v)}
              title="All pages"
              aria-label="Toggle page index"
              aria-expanded={showPagePicker}
              className={`flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100 ${
                showPagePicker ? "bg-neutral-200 text-[#630ed4]" : ""
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
            </button>

            {/* First Page */}
            <button
              type="button"
              onClick={() => goToPage(1, "prev")}
              disabled={isFirst}
              title="First page"
              aria-label="First page"
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 17l-5-5 5-5M18 17l-5-5 5-5"
                />
              </svg>
            </button>

            {/* Page Number Input */}
            <form onSubmit={submitPageInput} className="flex items-center gap-1.5 px-1">
              <input
                type="text"
                inputMode="numeric"
                aria-label="Current page number"
                value={pageInput}
                onFocus={(event) => event.currentTarget.select()}
                onChange={(event) => setPageInput(event.target.value.replace(/[^0-9]/g, ""))}
                onBlur={() => submitPageInput()}
                className="h-7 w-10 rounded border border-neutral-300 bg-neutral-50 text-center text-xs font-bold text-neutral-900 focus:border-[#630ed4] focus:outline-none"
              />
              <span className="text-xs font-semibold text-neutral-500">/ {numPages}</span>
            </form>

            {/* Last Page */}
            <button
              type="button"
              onClick={() => goToPage(numPages, "next")}
              disabled={isLast}
              title="Last page"
              aria-label="Last page"
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100 disabled:opacity-35"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 17l5-5-5-5M6 17l5-5-5-5"
                />
              </svg>
            </button>

            {isWide ? (
              <>
                <span className="mx-1 h-4 w-px bg-neutral-200" aria-hidden />
                <button
                  type="button"
                  onClick={() => setPreferSpread((v) => !v)}
                  title={spreadMode ? "Switch to single page" : "Switch to two-page booklet"}
                  aria-label={spreadMode ? "Switch to single page" : "Switch to two-page booklet"}
                  className="flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100"
                >
                  {spreadMode ? (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="6" y="3" width="12" height="18" rx="1.5" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2 5a2 2 0 012-2h6a2 2 0 012 2v14a1 1 0 00-1-1H4a2 2 0 01-2-2V5zM22 5a2 2 0 00-2-2h-6a2 2 0 00-2 2v14a1 1 0 011-1h7a2 2 0 002-2V5z"
                      />
                    </svg>
                  )}
                </button>
              </>
            ) : null}

            {/* Fullscreen */}
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              className="flex h-8 w-8 items-center justify-center rounded hover:bg-neutral-100"
            >
              {isFullscreen ? (
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 3v3a2 2 0 01-2 2H3m18 0h-3a2 2 0 01-2-2V3m0 18v-3a2 2 0 012-2h3M3 16h3a2 2 0 012 2v3"
                  />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
