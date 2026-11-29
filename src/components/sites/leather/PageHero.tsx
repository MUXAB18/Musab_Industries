import { StoneWord } from "./parts";

export type HeroPhoto = { src: string; width: number; height: number; id: string };

/** Top of an inner leather page: the title in front of a stone word, with a product on the rock where one fits. */
export default function LeatherPageHero({ title, lede, word, photo, children }: { title: string; lede?: string; word?: string; photo?: HeroPhoto; children?: React.ReactNode }) {
  return (
    <section className={`ls-hero ${photo ? "has-photo" : ""}`}>
      {word && (
        <div className="ls-hero-art" aria-hidden="true">
          <StoneWord word={word} id="page" />
          {photo && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ls-hero-rock" src="/hero/rock.webp" width={1302} height={144} alt="" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={`ls-hero-photo ls-p-${photo.id}`} src={photo.src} width={photo.width} height={photo.height} alt="" fetchPriority="high" />
            </>
          )}
        </div>
      )}
      <div className="wrap ls-hero-text">
        <h1><span>{title}</span></h1>
        {lede && <p className="ls-lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}
