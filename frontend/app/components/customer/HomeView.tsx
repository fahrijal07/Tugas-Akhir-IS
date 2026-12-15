"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Heart, ShoppingCart, Zap } from "lucide-react";
import { usePrefs } from "../../hooks/usePrefs";
import { useItems } from "../../hooks/useItems";
import { stockStatus, summarize } from "../../lib/stock";
import { CustomerHero } from "./CustomerHero";
import { GridSkeleton, ProductRow } from "./ProductGrid";
import { ErrorState } from "./StateMessage";

export function HomeView() {
  const { t } = usePrefs();
  const { items, loading, error, reload } = useItems();
  const s = summarize(items);
  const stats = [
    { label: t.totalItems, value: s.total, tone: "primary" },
    { label: t.inStock, value: s.inStock, tone: "ok" },
    { label: t.lowStock, value: s.low, tone: "warn" },
    { label: t.outStock, value: s.out, tone: "bad" },
  ];
  // Dua baris sorotan, semuanya dari data stok sebenarnya.
  const almostGone = items.filter((i) => i.stok > 0 && stockStatus(i.stok) === "low").sort((a, b) => a.stok - b.stok).slice(0, 10);
  const mostStock = [...items].filter((i) => i.stok > 0).sort((a, b) => b.stok - a.stok).slice(0, 10);
  const perks = [
    { icon: Zap, title: t.announce },
    { icon: ShoppingCart, title: t.cartNote },
    { icon: Heart, title: t.addFav },
  ];

  return (
    <>
      <CustomerHero />

      <section className="cp-section">
        {error ? (
          <ErrorState kind={error} onRetry={reload} />
        ) : (
          <div className="cp-stats">
            {stats.map((x, i) => (
              <motion.div
                key={x.label}
                className={`cp-stat cp-stat-${x.tone}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.35, delay: i * 0.06 }}
              >
                <span>{x.label}</span>
                <b>{loading ? "–" : x.value}</b>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {!error && (
        <>
          {loading && (
            <section className="cp-section">
              <GridSkeleton count={4} />
            </section>
          )}
          {almostGone.length > 0 && (
            <section className="cp-section">
              <div className="cp-section-head">
                <div>
                  <h2 className="cp-hot"><Zap size={22} /> {t.almostGone}</h2>
                  <p className="cp-muted">{t.almostGoneDesc}</p>
                </div>
                <Link href="/customer/catalog" className="cp-link-btn">{t.seeAll} <ArrowRight size={15} /></Link>
              </div>
              <ProductRow items={almostGone} />
            </section>
          )}
          {mostStock.length > 0 && (
            <section className="cp-section">
              <div className="cp-section-head">
                <div>
                  <h2>{t.mostStock}</h2>
                  <p className="cp-muted">{t.mostStockDesc}</p>
                </div>
                <Link href="/customer/catalog" className="cp-link-btn">{t.seeAll} <ArrowRight size={15} /></Link>
              </div>
              <ProductRow items={mostStock} />
            </section>
          )}
          <section className="cp-section">
            <div className="cp-perks">
              {perks.map((x) => (
                <div key={x.title} className="cp-perk"><x.icon size={22} /><span>{x.title}</span></div>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
