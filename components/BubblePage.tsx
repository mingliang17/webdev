import Link from "next/link";

/**
 * Shared layout for the standalone "bubble" pages (snowlotus, uslandreseller,
 * embroidery). Each page supplies its own copy + colour theme; the markup lives
 * here once.
 *
 * Theme values are complete, literal Tailwind class names on purpose: Tailwind
 * only generates CSS for class names it can find as whole strings in the source,
 * so they must not be assembled from fragments.
 */

export type BubbleTheme = {
  bg: string;
  bg80: string;
  selection: string;
  backHover: string;
  navActive: string;
  mediaTo: string;
  overlayFrom: string;
  /** Primary accent (text) and secondary accent (text) */
  textA: string;
  textB: string;
  bgA10: string;
  bgA15: string;
  bgA20: string;
  borderA20: string;
  borderA30: string;
  dotA: string;
  dotB: string;
  bar: string;
  cta: string;
  ctaShadow: string;
};

type NavLink = { href: string; label: string };

export type BubbleContent = {
  /** Folder name under app/pages, e.g. "embroidery" */
  slug: string;
  /** Position in the switcher, "01"–"05"; also selects /images/bubbles/bubble_<n>.png */
  num: string;
  title: string;
  badge: string;
  showcase: string;
  secondary: { title: string; text: string; button: string };
  price: string;
  description: string;
  stats: { label: string; val: string }[];
  highlights: [string, string, string];
  action: NavLink;
  narrative: {
    eyebrow: string;
    heading: string;
    text: string;
    steps: { n: string; title: string; text: string; color: string }[];
  };
  prev: NavLink;
  next: NavLink & { arrow: string };
};

const PAGES = [
  { n: "01", href: "/pages/nifashion" },
  { n: "02", href: "/pages/ehealthy" },
  { n: "03", href: "/pages/snowlotus" },
  { n: "04", href: "/pages/uslandreseller" },
  { n: "05", href: "/pages/embroidery" },
];

export default function BubblePage({
  theme: t,
  slug,
  num,
  title,
  badge,
  showcase,
  secondary,
  price,
  description,
  stats,
  highlights,
  action,
  narrative,
  prev,
  next,
}: BubbleContent & { theme: BubbleTheme }) {
  const dots = [t.dotA, t.dotB, t.dotA];

  return (
    <main className={`min-h-screen ${t.bg} text-[#FBF1DE] antialiased ${t.selection}`}>
      {/* TOP NAVIGATION BAR */}
      <header className={`sticky top-0 z-50 backdrop-blur-md ${t.bg80} border-b border-white/10 px-6 py-4`}>
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className={`group inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-[#FBF1DE]/70 ${t.backHover} transition-colors`}
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            Back to BePearls Enterprise
          </Link>

          {/* Quick Bubble Page Switcher */}
          <nav className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-full p-1 text-xs font-mono">
            {PAGES.map((p) =>
              p.n === num ? (
                <span key={p.n} className={`px-3 py-1 rounded-full ${t.navActive} font-bold shadow-sm`}>
                  {p.n}
                </span>
              ) : (
                <Link
                  key={p.n}
                  href={p.href}
                  className="px-3 py-1 rounded-full text-[#FBF1DE]/60 hover:text-[#FBF1DE] hover:bg-white/10 transition-colors"
                >
                  {p.n}
                </Link>
              ),
            )}
          </nav>
        </div>
      </header>

      {/* HERO & MEDIA SHOWCASE */}
      <section className="max-w-6xl mx-auto px-6 pt-12 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Visual Media Container */}
          <div className="lg:col-span-7 space-y-6">
            <div className={`group relative rounded-3xl overflow-hidden aspect-[4/3] bg-gradient-to-br from-neutral-900 ${t.mediaTo} border border-white/15 shadow-2xl`}>
              <img
                src={`/images/bubbles/bubble_${Number(num)}.png`}
                alt={`Bubble ${Number(num)}: ${title}`}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${t.overlayFrom} via-transparent to-transparent opacity-60`} />

              {/* Floating Badge */}
              <div className={`absolute top-5 left-5 ${t.bg80} backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15 text-xs font-mono tracking-wider ${t.textB}`}>
                {`● BATCH ${num} / ${badge}`}
              </div>

              <div className="absolute bottom-5 left-5 right-5 flex justify-between items-end">
                <div>
                  <p className="text-xs font-mono uppercase text-[#FBF1DE]/60">Custom Media Slot</p>
                  <p className="text-sm font-semibold text-[#FBF1DE]">{showcase}</p>
                </div>
                <span className={`text-xs font-mono px-2.5 py-1 rounded ${t.bgA20} ${t.textA} border ${t.borderA30}`}>
                  Customizable
                </span>
              </div>
            </div>

            {/* Secondary Media Card */}
            <div className="rounded-2xl p-6 bg-white/[0.03] border border-white/10 backdrop-blur-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-lg text-[#FBF1DE]">{secondary.title}</h4>
                <p className="text-sm text-[#FBF1DE]/60 mt-0.5">{secondary.text}</p>
              </div>
              <button className="shrink-0 px-4 py-2 text-xs font-mono uppercase tracking-wider rounded-full bg-white/10 hover:bg-white/20 text-[#FBF1DE] transition-colors border border-white/15">
                {secondary.button}
              </button>
            </div>
          </div>

          {/* Right Column: Editorial Copy, Pricing, & Customization Guide */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${t.bgA15} border ${t.borderA30} ${t.textA} text-xs font-mono uppercase tracking-widest mb-4`}>
                {`Bubble Page #${num}`}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#FBF1DE] leading-[1.05]">
                {title}
              </h1>
              <p className={`text-2xl font-mono ${t.textB} mt-3`}>
                {`${price} `}
                <span className="text-xs text-[#FBF1DE]/50 font-normal">/ 6-Pack Cans</span>
              </p>
            </div>

            <p className="text-lg text-[#FBF1DE]/80 leading-relaxed font-light">{description}</p>

            {/* Developer Customization Hint */}
            <div className={`p-4 rounded-xl ${t.bgA10} border ${t.borderA20} text-xs font-mono text-[#FBF1DE]/80 space-y-1`}>
              <span className={`${t.textA} font-bold block`}>💡 Developer Note:</span>
              <p>
                This is a fully independent page located at <code className="text-white bg-black/40 px-1 py-0.5 rounded">{`app/pages/${slug}/page.tsx`}</code>. You can customize the layout, text, pictures, or animations here without affecting any other bubble.
              </p>
            </div>

            {/* Flavor Tasting Radar */}
            <div className="border-t border-white/10 pt-6 space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#FBF1DE]/50">
                Sensory Profile
              </h3>
              <div className="space-y-2">
                {stats.map((stat) => (
                  <div key={stat.label} className="text-xs font-mono flex items-center justify-between">
                    <span className="text-[#FBF1DE]/70">{stat.label}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className={`h-full bg-gradient-to-r ${t.bar}`} style={{ width: stat.val }} />
                      </div>
                      <span className={`${t.textB} w-8 text-right`}>{stat.val}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Key Highlights */}
            <div className="border-t border-white/10 pt-6 space-y-3">
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#FBF1DE]/50">
                Key Highlights
              </h3>
              <ul className="space-y-2 text-sm text-[#FBF1DE]/80">
                {highlights.map((text, i) => (
                  <li key={text} className="flex items-center gap-2.5">
                    <span className={`w-1.5 h-1.5 rounded-full ${dots[i]}`} />
                    {text}
                  </li>
                ))}
              </ul>
            </div>

            {/* Actions */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button className={`flex-1 py-3.5 px-6 rounded-full ${t.cta} font-semibold text-sm transition-all shadow-lg ${t.ctaShadow}`}>
                {`Acquire Batch ${num}`}
              </button>
              <Link
                href={action.href}
                className="py-3.5 px-6 rounded-full bg-white/10 hover:bg-white/15 text-[#FBF1DE] font-semibold text-sm transition-all border border-white/15 text-center"
              >
                {action.label}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* EDITORIAL NARRATIVE SECTION */}
      <section className="border-t border-white/10 bg-white/[0.02] py-20 px-6">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <span className={`text-xs font-mono uppercase tracking-widest ${t.textA}`}>
              {narrative.eyebrow}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#FBF1DE]">{narrative.heading}</h2>
            <p className="text-[#FBF1DE]/60 max-w-xl mx-auto text-sm leading-relaxed">{narrative.text}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {narrative.steps.map((s) => (
              <div key={s.n} className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                <div className={`text-xl font-mono ${s.color}`}>{s.n}</div>
                <h3 className="font-display text-lg text-[#FBF1DE]">{s.title}</h3>
                <p className="text-xs text-[#FBF1DE]/70 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER / NEXT BUBBLE TEASER */}
      <footer className="border-t border-white/10 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <Link
            href={prev.href}
            className="group flex items-center gap-2 text-xs font-mono text-[#FBF1DE]/70 hover:text-white"
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            {prev.label}
          </Link>
          <Link
            href={next.href}
            className="group flex items-center gap-3 px-5 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-mono text-[#FBF1DE] transition-all"
          >
            <span>{next.label}</span>
            <span className="transition-transform group-hover:translate-x-1">{next.arrow}</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}
