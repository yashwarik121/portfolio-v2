import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative w-[calc(100vw-2.5rem)] max-w-[360px] border-2 border-foreground bg-background p-3 shadow-[6px_6px_0_0_hsl(var(--foreground))]"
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
                  aria-label="Open playlist in Spotify"
                  className="inline-flex items-center gap-1 border-2 border-foreground bg-bone px-2 py-1 font-mono text-[11px] font-bold uppercase transition-colors hover:bg-foreground hover:text-background"
                >
                  Spotify <ArrowUpRight className="h-3 w-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close music player"
                  className="inline-flex h-7 w-7 items-center justify-center border-2 border-foreground bg-hot text-paper transition-transform hover:scale-105"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <iframe
              title="Yash Warik Spotify Playlist"
              src={EMBED_URL}
              width="100%"
              height="352"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block w-full"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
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
