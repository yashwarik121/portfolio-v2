import { ArrowUpRight, Disc3 } from "lucide-react";
import { Sticker } from "../Sticker";

const PLAYLIST_ID = "0clAkvVCXLAomZj9fTSkku";
const PLAYLIST_URL = `https://open.spotify.com/playlist/${PLAYLIST_ID}`;
const EMBED_URL = `https://open.spotify.com/embed/playlist/${PLAYLIST_ID}?utm_source=generator&theme=0`;

export const OnRotation = () => (
  <section id="music" className="relative noise border-b-2 border-foreground bg-bone py-24">
    <div className="mx-auto max-w-7xl px-6">
      <div className="mb-12 flex items-end justify-between gap-6">
        <h2 className="font-display text-6xl md:text-8xl font-black leading-[0.85] tracking-tighter">
          on <em className="italic text-hot">rotation</em>
        </h2>
        <Sticker color="acid" rotate={3}>headphones on</Sticker>
      </div>

      <div className="grid items-center gap-10 md:grid-cols-12">
        <div className="md:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-3 border-2 border-foreground bg-background px-4 py-2 font-mono text-xs uppercase sticker">
            <Disc3 className="h-4 w-4 text-hot spin-slow" />
            <span>now spinning · spotify</span>
          </div>

          <p className="font-grotesk text-xl md:text-2xl leading-snug">
            What’s playing while I ship code, tweak pixels, or doomscroll at 2&nbsp;AM. Hit play right here or open the full mix.
          </p>

          <a
            href={PLAYLIST_URL}
            target="_blank"
            rel="noreferrer"
            className="sticker inline-flex items-center gap-2 border-2 border-foreground bg-foreground px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-background"
          >
            Open in Spotify <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>

        <div className="md:col-span-7 relative">
          <div className="relative border-2 border-foreground bg-background p-3 shadow-[6px_6px_0_0_hsl(var(--foreground))]">
            <div className="absolute -top-4 -right-3 z-10">
              <Sticker color="hot" rotate={5}>press play</Sticker>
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
          </div>
        </div>
      </div>
    </div>
  </section>
);
