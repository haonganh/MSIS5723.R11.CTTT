import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import shuttlecockSvg from '@/assets/shuttlecock.svg';
import { Button } from '@/components/ui/button';

interface HeroProps {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  ctaLabel: string;
  ctaTo: string;
  compact?: boolean;
}

export function Hero({
  eyebrow,
  titleLine1,
  titleLine2,
  subtitle,
  ctaLabel,
  ctaTo,
  compact = false,
}: HeroProps) {
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(
      { reduceMotion: '(prefers-reduced-motion: reduce)' },
      (context) => {
        if (context.conditions?.reduceMotion) return;
        gsap.from('.rc-hero-copy', {
          y: 12,
          opacity: 0,
          duration: 0.35,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
        gsap.from('.rc-hero-shuttle', {
          y: 10,
          scale: 0.96,
          opacity: 0,
          duration: 0.4,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      },
      el
    );
    return () => mm.revert();
  }, []);

  if (compact) {
    return (
      <section
        ref={containerRef}
        className="relative overflow-hidden rounded-[17px] bg-[#064739] px-7 py-7 text-white sm:px-10 sm:py-8"
      >
        <div className="rc-hero-copy relative z-10 max-w-[540px]">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight sm:text-[36px]">
            {titleLine1}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#C8DDD6]">{subtitle}</p>
        </div>

        {/* Tilted CSS badminton court lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-10 hidden h-[240px] w-[420px] rotate-[16deg] sm:block"
        >
          <div className="rc-court-graphic h-full w-full">
            <div className="rc-court-service-top" />
            <div className="rc-court-service-bottom" />
            <div className="rc-court-center-top" />
            <div className="rc-court-center-bottom" />
            <div className="rc-court-net" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      className="relative overflow-hidden rounded-[17px] bg-[#064739] px-7 py-10 text-white sm:px-12 sm:py-14"
    >
      <div className="rc-hero-copy relative z-10 max-w-[560px]">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B7D3C9]">
          {eyebrow}
        </p>
        <h1 className="mt-4 text-[42px] font-bold leading-[1.06] tracking-tight text-white sm:text-[56px]">
          <span className="block">{titleLine1}</span>
          <span className="block italic text-[#CEFC64]">{titleLine2}</span>
        </h1>
        <p className="mt-5 max-w-[440px] text-[15px] text-[#D1E3DD]">{subtitle}</p>
        <div className="mt-7">
          <Button asChild variant="lime" size="lg" className="rounded-[10px] px-5 font-bold">
            <Link to={ctaTo}>{ctaLabel}</Link>
          </Button>
        </div>
      </div>

      {/* Right tilted CSS badminton court + vector shuttlecock */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -right-16 hidden h-[460px] w-[540px] rotate-[24deg] md:block lg:right-[-24px] lg:w-[580px]"
      >
        <div className="rc-court-graphic h-full w-full">
          <div className="rc-court-service-top" />
          <div className="rc-court-service-bottom" />
          <div className="rc-court-center-top" />
          <div className="rc-court-center-bottom" />
          <div className="rc-court-net" />
        </div>
      </div>
      <img
        src={shuttlecockSvg}
        alt=""
        aria-hidden="true"
        className="rc-hero-shuttle pointer-events-none absolute right-[9%] top-1/2 hidden w-[235px] -translate-y-1/2 drop-shadow-xl md:block lg:right-[11%] lg:w-[270px]"
      />
    </section>
  );
}

export function AuthCourtPanel() {
  return (
    <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden bg-[#064739] p-8 text-white sm:min-h-[460px] sm:p-11">
      <div className="relative z-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B7D3C9]">
          RALLY COURT
        </p>
        <h1 className="mt-5 text-[40px] font-bold leading-[1.06] tracking-tight sm:text-[48px]">
          <span className="block text-white">See you</span>
          <span className="block italic text-[#CEFC64]">on court.</span>
        </h1>
      </div>

      {/* Tilted CSS court & shuttlecock in lower-right corner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-20 h-[270px] w-[320px] rotate-[26deg] opacity-95"
      >
        <div className="rc-court-graphic h-full w-full">
          <div className="rc-court-service-top" />
          <div className="rc-court-service-bottom" />
          <div className="rc-court-center-top" />
          <div className="rc-court-center-bottom" />
          <div className="rc-court-net" />
        </div>
      </div>
      <img
        src={shuttlecockSvg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 right-5 w-[165px] drop-shadow-lg sm:w-[185px]"
      />
    </div>
  );
}
