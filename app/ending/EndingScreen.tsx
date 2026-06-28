"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { mantleJpEdCharacters, type MantleJpEdCharacter } from "./mantlejpEdCharacters";

const TOTAL_SLIDES = 17;
const AUTO_ADVANCE_MS = 6500;
type Language = "ja" | "en";

const awardEnglish: Record<string, string> = {
  "🎎ひな祭りイベント — ベストアート賞": "Hinamatsuri Event — Best Art Award",
  "🎎ひな祭りイベント — ベストストーリー賞": "Hinamatsuri Event — Best Story Award",
  "🌸新学期応援キャンペーン — AI部門 最優秀賞": "New Semester Support Campaign — AI Grand Prize",
  "🌸新学期応援キャンペーン — AI部門 優秀賞": "New Semester Support Campaign — AI Excellence Award",
  "🌸新学期応援キャンペーン — DeFi部門 最優秀賞": "New Semester Support Campaign — DeFi Grand Prize",
  "🌸新学期応援キャンペーン — DeFi部門 優秀賞": "New Semester Support Campaign — DeFi Excellence Award",
  "🌸新学期応援キャンペーン — RWA部門 最優秀賞": "New Semester Support Campaign — RWA Grand Prize",
  "🌸新学期応援キャンペーン — RWA部門 優秀賞": "New Semester Support Campaign — RWA Excellence Award",
  "Mantle × RWA — 最優秀賞": "Mantle × RWA — Grand Prize",
  "Mantle × RWA — 2位": "Mantle × RWA — 2nd Place",
  "Mantle × RWA — 3位": "Mantle × RWA — 3rd Place",
};

function assetPath(path: string) {
  return `/assets/ed/${path.replace(/^assets\//, "")}`;
}

function getAwardText(award: string, language: Language) {
  return language === "en" ? awardEnglish[award] ?? award : award;
}

function Sparkles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {[8, 19, 33, 47, 62, 76, 89].map((left, index) => (
        <span
          key={left}
          className="ed-sparkle absolute text-[#00ff88]"
          style={{ left: `${left}%`, top: `${12 + ((index * 17) % 72)}%`, animationDelay: `${index * 180}ms` }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}

function CatImage({ character, sizes = "55vw" }: { character: MantleJpEdCharacter; sizes?: string }) {
  return (
    <Image
      alt={`${character.display_name} cat character`}
      className="object-contain"
      fill
      priority={character.id <= 2}
      sizes={sizes}
      src={assetPath(character.cat_image)}
    />
  );
}

function IntroSlide({ language }: { language: Language }) {
  const isEn = language === "en";
  return (
    <div className="ed-slide flex h-full w-full flex-col items-center justify-center text-center">
      <p className="text-[10px] text-white/55">COMPANION INTRODUCTION</p>
      <div className="my-10 h-px w-20 bg-[#00ff88]" />
      <h2 className="text-4xl font-black leading-relaxed text-[#00ff88] mantle-glow">
        {isEn ? "Companions" : "仲間紹介"}
      </h2>
      <p className="mt-8 text-[12px] leading-7 text-white/75">
        {isEn ? (
          <>
            Meet the friends
            <br />
            who shared this adventure!
          </>
        ) : (
          <>
            一緒に冒険した
            <br />
            戦友たちを紹介します！
          </>
        )}
      </p>
      <div className="my-10 h-px w-20 bg-[#00ff88]" />
      <p className="text-[9px] text-white/40">MANTLE QUEST 2026</p>
    </div>
  );
}

function WinnerSlide({ character, language }: { character: MantleJpEdCharacter; language: Language }) {
  return (
    <div className="ed-slide flex h-full w-full min-h-0 flex-col items-center text-center">
      <div className="relative min-h-0 w-full flex-1 overflow-hidden border-2 border-[#00ff88] bg-[#07120c] shadow-[0_0_18px_rgba(0,255,136,0.18)]">
        <CatImage character={character} />
        <span className="absolute left-2 top-2 border border-[#00ff88] bg-black/85 px-2 py-1 text-[8px] text-[#00ff88]">
          WINNER {String(character.id).padStart(2, "0")}
        </span>
      </div>

      <h2 className="mt-3 break-words text-xl font-black leading-6 text-[#00ff88]">{character.display_name}</h2>

      <div className="mt-2 flex shrink-0 items-center justify-center gap-2">
        <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-black">
          <Image
            alt={`${character.display_name} X profile`}
            className="object-cover"
            fill
            sizes="40px"
            src={assetPath(character.x_pfp_image)}
          />
        </div>
        <a
          className="break-all text-[10px] font-bold text-white underline decoration-[#00ff88] underline-offset-4"
          href={character.x_url}
          rel="noreferrer"
          target="_blank"
        >
          {character.x_handle} ↗
        </a>
      </div>

      <div className="mt-3 w-full shrink-0 border-2 border-white bg-black p-3 text-left">
        <p className="mb-2 text-[8px] text-[#00ff88]">{language === "en" ? "AWARD HISTORY" : "受賞履歴"}</p>
        <div className="clear-comment-scroll max-h-20 overflow-y-auto pr-1">
          {character.awards.map((award) => (
            <p key={award} className="mb-1 text-[9px] font-bold leading-4 text-white/85">
              {getAwardText(award, language)}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

function SupporterSlide({ character, language }: { character: MantleJpEdCharacter; language: Language }) {
  return (
    <div className="ed-slide flex h-full w-full min-h-0 flex-col items-center text-center">
      <p className="text-[9px] text-white/55">PEOPLE SUPPORTING THE JAPANESE COMMUNITY</p>
      <h2 className="mt-1 text-xl font-black text-[#00ff88] mantle-glow">Special Thanks</h2>

      <div className="relative mt-3 min-h-0 w-full flex-1 overflow-hidden border-2 border-[#00ff88] bg-[#07120c] shadow-[0_0_18px_rgba(0,255,136,0.18)]">
        <CatImage character={character} />
        <span className="absolute left-2 top-2 border border-[#00ff88] bg-black/85 px-2 py-1 text-[8px] text-[#00ff88]">
          SUPPORTER {String(character.id - 12).padStart(2, "0")}
        </span>
      </div>

      <h3 className="mt-3 text-xl font-black text-[#00ff88]">{character.display_name}</h3>

      <div className="mt-2 flex shrink-0 items-center justify-center gap-2">
        <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-white bg-black">
          <Image
            alt={`${character.display_name} X profile`}
            className="object-cover"
            fill
            sizes="40px"
            src={assetPath(character.x_pfp_image)}
          />
        </div>
        <a
          className="break-all text-[10px] font-bold text-white underline decoration-[#00ff88] underline-offset-4"
          href={character.x_url}
          rel="noreferrer"
          target="_blank"
        >
          {character.x_handle} ↗
        </a>
      </div>

      <div className="mt-3 w-full shrink-0 border-2 border-white bg-black p-3 text-center">
        <p className="text-[9px] font-bold leading-5 text-white/85">
          {language === "en" ? "A supporter of the Mantle Japanese community" : "Mantleコミュニティを支えてくれる人"}
        </p>
      </div>
    </div>
  );
}

function GroupSlide() {
  return (
    <div className="ed-slide flex h-full w-full min-h-0 flex-col items-center text-center">
      <p className="text-[9px] text-white/55">MANTLE QUEST 2026</p>
      <h2 className="mt-1 text-xl font-black text-[#00ff88] mantle-glow">OUR MANTLE JP PARTY</h2>

      <div
        className="relative mt-3 min-h-0 w-full flex-1 overflow-hidden bg-black"
        style={{ backgroundColor: "#000000" }}
      >
        <Image
          alt="Mantle Japanese Community group wallpaper"
          className="bg-black object-contain"
          fill
          priority
          sizes="390px"
          style={{ backgroundColor: "#000000", objectFit: "contain" }}
          src="/assets/ed/mantlejp_mobile_wallpaper.png"
        />
      </div>

      <a
        className="mt-3 block w-full shrink-0 border-2 border-[#00ff88] bg-[#00ff88] px-3 py-3 text-[10px] font-black text-black active:bg-black active:text-[#00ff88]"
        download="mantle-quest-2026-mobile-wallpaper.png"
        href="/assets/ed/mantlejp_mobile_wallpaper.png"
      >
        DOWNLOAD MOBILE WALLPAPER
      </a>
    </div>
  );
}

export default function EndingScreen({ language, onBack }: { language: Language; onBack: () => void }) {
  const [slideIndex, setSlideIndex] = useState(0);
  const winners = useMemo(() => mantleJpEdCharacters.filter((character) => character.category === "winner"), []);
  const supporters = useMemo(
    () => mantleJpEdCharacters.filter((character) => character.category === "community_supporter"),
    [],
  );

  useEffect(() => {
    if (slideIndex >= TOTAL_SLIDES - 1) {
      return;
    }
    const timer = window.setTimeout(() => setSlideIndex((current) => current + 1), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [slideIndex]);

  const winner = slideIndex >= 1 && slideIndex <= 12 ? winners[slideIndex - 1] : null;
  const supporter = slideIndex >= 13 && slideIndex <= 15 ? supporters[slideIndex - 13] : null;

  function nextSlide() {
    setSlideIndex((current) => Math.min(TOTAL_SLIDES - 1, current + 1));
  }

  function prevSlide() {
    setSlideIndex((current) => Math.max(0, current - 1));
  }

  return (
    <main className="phone-page">
      <section className="phone-viewport ed-background flex flex-col px-3 py-3 text-center">
        <Sparkles />
        <header className="relative z-20 flex shrink-0 items-center justify-between border-b-2 border-white pb-2 text-left">
          <div>
            <p className="text-[8px] text-[#00ff88]">ENDING — MEMORY CHEST</p>
            <p className="mt-1 text-xs font-black">SLIDE {slideIndex + 1} / {TOTAL_SLIDES}</p>
          </div>
          <button
            className="border-2 border-white bg-white px-3 py-2 text-[9px] font-black text-black active:bg-black active:text-white"
            type="button"
            onClick={() => setSlideIndex(TOTAL_SLIDES - 1)}
          >
            SKIP
          </button>
        </header>

        <div key={slideIndex} className="relative z-10 my-2 min-h-0 flex-1 overflow-hidden border-2 border-white bg-black/85 p-2">
          {slideIndex === 0 ? <IntroSlide language={language} /> : null}
          {winner ? <WinnerSlide character={winner} language={language} /> : null}
          {supporter ? <SupporterSlide character={supporter} language={language} /> : null}
          {slideIndex === 16 ? <GroupSlide /> : null}
        </div>

        <footer className="relative z-20 grid shrink-0 grid-cols-2 gap-3">
          <button className="pixel-button text-xs" disabled={slideIndex === 0} type="button" onClick={prevSlide}>
            PREV
          </button>
          {slideIndex < TOTAL_SLIDES - 1 ? (
            <button className="pixel-button text-xs" type="button" onClick={nextSlide}>
              NEXT
            </button>
          ) : (
            <button className="pixel-button text-[10px]" type="button" onClick={onBack}>
              BACK TO FIELD
            </button>
          )}
        </footer>
      </section>
    </main>
  );
}
