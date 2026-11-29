/* eslint-disable @next/next/no-img-element */
import { Ghost } from "./parts";

export type HeroPhoto = { src: string; width: number; height: number };

/** Top of an inner surgical page: the title on the sky side, the ocean cut on a slant, an instrument across it. */
export default function SurgicalPageHero({ title, lede, word, photo, children }: { title: string; lede?: string; word?: string; photo?: HeroPhoto; children?: React.ReactNode }) {
  return (
    <section className={`ss-hero ${photo ? "has-photo" : ""}`}>
      <div className="ss-hero-art" aria-hidden="true">
        <span className="ss-wedge" />
        {word && <Ghost word={word} />}
        {photo && <img className="ss-hero-photo" src={photo.src} width={photo.width} height={photo.height} alt="" fetchPriority="high" />}
      </div>
      <div className="wrap ss-hero-text">
        <h1><span>{title}</span></h1>
        {lede && <p className="ss-lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}
