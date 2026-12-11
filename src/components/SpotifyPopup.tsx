import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Disc3, X } from "lucide-react";
import { Sticker } from "./Sticker";

const PLAYLIST_ID = "0clAkvVCXLAomZj9fTSkku";
const PLAYLIST_URL = `https://open.spotify.com/playlist/${PLAYLIST_ID}`;
const EMBED_URL = `https://open.spotify.com/embed/playlist/${PLAYLIST_ID}?utm_source=generator&theme=0`;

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

            <div className="mb-2.5 flex items-center justify-end gap-2">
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
        className="sticker inline-flex items-center gap-2.5 border-2 border-foreground bg-background px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-tight"
      >
        <Disc3 className="h-4 w-4 text-hot spin-slow" />
        <span>{open ? "hide tunes" : "on rotation"}</span>
      </button>
    </div>
  );
};
