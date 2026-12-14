import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { Sticker } from "./Sticker";

const PLAYLIST_ID = "0clAkvVCXLAomZj9fTSkku";
const PLAYLIST_URL = `https://open.spotify.com/playlist/${PLAYLIST_ID}`;
const EMBED_URL = `https://open.spotify.com/embed/playlist/${PLAYLIST_ID}?utm_source=generator&theme=0`;

const VinylRecord = ({ size = "sm" }: { size?: "sm" | "md" }) => {
  const dims = size === "md" ? "h-10 w-10" : "h-6 w-6";
  const labelDims = size === "md" ? "h-4 w-4" : "h-2.5 w-2.5";
  const holeDims = size === "md" ? "h-1.5 w-1.5" : "h-1 w-1";

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${dims}`}>
      <motion.span
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
        className="relative flex h-full w-full items-center justify-center rounded-full border-2 border-foreground bg-zinc-900 shadow-inner"
      >
        {/* Vinyl grooves & light sheen */}
        <span
          className="pointer-events-none absolute inset-0 rounded-full opacity-35"
          style={{
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(255,255,255,0.5) 35deg, transparent 70deg, transparent 180deg, rgba(255,255,255,0.4) 215deg, transparent 250deg)",
          }}
        />
        <span className="pointer-events-none absolute inset-[3px] rounded-full border border-white/15" />
        {/* Center label */}
        <span className={`relative flex items-center justify-center rounded-full bg-hot border border-foreground ${labelDims}`}>
          <span className={`rounded-full bg-background ${holeDims}`} />
        </span>
      </motion.span>
    </span>
  );
};

export const SpotifyPopup = () => {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) setHasOpened(true);
      return next;
    });
  };

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  return (
    <div ref={containerRef} className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end">
      {/* Keep the popup & iframe mounted so music continues playing when minimized */}
      <motion.div
        initial={false}
        animate={{
          opacity: open ? 1 : 0,
          y: open ? 0 : 16,
          scale: open ? 1 : 0.96,
        }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        aria-hidden={!open}
        className={`absolute bottom-full right-0 mb-3 w-[calc(100vw-2rem)] max-w-[360px] border-2 border-foreground bg-background p-3 shadow-[6px_6px_0_0_hsl(var(--foreground))] ${
          open ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div className="absolute -top-3.5 left-3">
          <Sticker color="acid" rotate={-3}>on rotation</Sticker>
        </div>

        <div className="mb-2.5 flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2.5">
            <VinylRecord size="md" />
            <div className="leading-tight">
              <div className="font-mono text-[10px] uppercase opacity-60">now spinning</div>
              <div className="font-display text-sm font-black tracking-tight">spotify mix</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={PLAYLIST_URL}
              target="_blank"
              rel="noreferrer"
              tabIndex={open ? 0 : -1}
              aria-label="Open playlist in Spotify"
              className="inline-flex items-center gap-1 border-2 border-foreground bg-bone px-2 py-1 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-foreground hover:text-background"
            >
              Spotify <ArrowUpRight className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              aria-label="Close music player"
              className="inline-flex h-7 w-7 items-center justify-center border-2 border-foreground bg-hot text-paper transition-transform hover:scale-105"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {hasOpened && (
          <iframe
            title="Yash Warik Spotify Playlist"
            src={EMBED_URL}
            width="100%"
            height="352"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            className="block h-[300px] w-full sm:h-[352px]"
          />
        )}
      </motion.div>

      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-label={open ? "Minimize music player" : "Open music player"}
        className="sticker inline-flex items-center gap-2.5 border-2 border-foreground bg-background px-3.5 py-2 font-mono text-xs font-bold uppercase tracking-tight"
      >
        <VinylRecord size="sm" />
        <span>{open ? "hide tunes" : "on rotation"}</span>
      </button>
    </div>
  );
};
