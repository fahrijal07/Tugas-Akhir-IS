"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Boxes, Heart, PackageCheck, Tag, Zap } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { SearchBox } from "./SearchBox";

export function CustomerHero() {
  const { t } = usePrefs();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  // Parallax ringan: objek melayang bergeser mengikuti kursor.
  function onMove(e: React.PointerEvent<HTMLElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--px", String((e.clientX - r.left) / r.width - 0.5));
    el.style.setProperty("--py", String((e.clientY - r.top) / r.height - 0.5));
  }

  const fade = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, delay, ease: "easeOut" as const },
  });

  return (
    <section ref={ref} className="cp-hero" onPointerMove={onMove}>
      <div className="cp-hero-copy">
        <motion.h1 {...fade(0)}>{t.heroTitle}</motion.h1>
        <motion.p {...fade(0.1)}>{t.heroSub}</motion.p>
        <motion.div {...fade(0.2)} className="cp-hero-search">
          <SearchBox large />
        </motion.div>
        <motion.div {...fade(0.3)} className="cp-hero-chips">
          <Link href="/customer/catalog" className="cp-btn cp-btn-primary cp-btn-lg">
            {t.explore} <ArrowRight size={18} />
          </Link>
          <Link href="/customer/catalog?status=available"><PackageCheck size={16} /> {t.available}</Link>
          <Link href="/customer/catalog?status=low"><Zap size={16} /> {t.almostGone}</Link>
          <Link href="/customer/catalog?status=fav"><Heart size={16} /> {t.favorite}</Link>
        </motion.div>
      </div>

      <div className="cp-hero-scene" aria-hidden="true">
        <div className="cp-float cp-float-1"><Boxes size={34} /></div>
        <div className="cp-float cp-float-2"><PackageCheck size={30} /></div>
        <div className="cp-float cp-float-3"><Tag size={26} /></div>
        <div className="cp-cube-scene cp-cube-hero">
          <div className="cp-cube"><i /><i /><i /><i /><i /><i /></div>
        </div>
      </div>
    </section>
  );
}
