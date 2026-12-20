import Link from "next/link";

export type BubbleTheme = {
  bg: string;
  bg80: string;
  selection: string;
  backHover: string;
  navActive: string;
  mediaTo: string;
  overlayFrom: string;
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
  slug: string;
  num: string;
  image?: string;
  imagePosition?: string;
  /** Optional video URL: supports local/CDN .mp4 or YouTube URLs (youtu.be, watch?v=, /embed/) */
  video?: string;
  /** Optional poster image shown before a local/CDN video plays */
  videoPoster?: string;
  title: string;
  badge: string;
  showcase: string;
  secondary: { title: string; text: string; button: string };
  price: string;
  description: string;
  stats?: { label: string; val: string }[];
  highlights?: string[];
  action?: NavLink;
  narrative: {
    eyebrow: string;
    heading: string;
    text: string;
    steps: { n: string; title: string; text: string; color: string }[];
  };
  prev: NavLink;
  next: NavLink & { arrow: string };
};

const DEFAULT_THEME: BubbleTheme = {
  bg: "bg-cream-1",
  bg80: "bg-cream-1/80",
  selection: "selection:bg-gray-800 selection:text-white",
  backHover: "hover:text-gray-900",
  navActive: "bg-gray-800 text-white",
  mediaTo: "to-gray-200",
  overlayFrom: "from-gray-900/75",
  textA: "text-gray-700",
  textB: "text-gray-500",
  bgA10: "bg-gray-500/10",
  bgA15: "bg-gray-500/15",
  bgA20: "bg-gray-500/20",
  borderA20: "border-gray-400/20",
  borderA30: "border-gray-400/30",
  dotA: "bg-gray-700",
  dotB: "bg-gray-400",
  bar: "from-gray-700 to-gray-400",
  cta: "bg-gray-800 hover:bg-gray-700 text-white",
  ctaShadow: "shadow-gray-900/20",
};

const PAGES = [
  { n: "01", href: "/pages/nifashion" },
  { n: "02", href: "/pages/ehealthy" },
  { n: "03", href: "/pages/snowlotus" },
  { n: "04", href: "/pages/uslandreseller" },
  { n: "05", href: "/pages/embroidery" },
];

function toYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) return url;
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export default function BubblePage({
  num,
  image,
  imagePosition,
  video,
  videoPoster,
  title,
  badge,
  showcase,
  secondary,
  price,
  description,
  stats,
  highlights,
  narrative,
  prev,
  next,
}: BubbleContent & { theme?: BubbleTheme }) {
  const t = DEFAULT_THEME;
  const dots = [t.dotA, t.dotB, t.dotA];
  const imgSrc = image ?? `/images/bubbles/bubble_${Number(num)}.png`;
  const objectPos = imagePosition ?? "object-center";
  const ytEmbed = video ? toYouTubeEmbedUrl(video) : null;

  return (
    <main className={`min-h-screen ${t.bg} text-gray-900 antialiased ${t.selection}`}>
      {/* TOP NAVIGATION BAR */}
      <header className={`sticky top-0 z-50 backdrop-blur-md ${t.bg80} border-b border-gray-900/10 px-6 py-4`}>
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className={`group inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-gray-600 ${t.backHover} transition-colors`}
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            Back to BePearls Enterprise
          </Link>

          <nav className="flex items-center gap-1.5 bg-gray-900/5 border border-gray-900/10 rounded-full p-1 text-xs font-mono">
            {PAGES.map((p) =>
              p.n === num ? (
                <span key={p.n} className={`px-3 py-1 rounded-full ${t.navActive} font-bold shadow-sm`}>
                  {p.n}
                </span>
              ) : (
                <Link
                  key={p.n}
                  href={p.href}
                  className="px-3 py-1 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-900/10 transition-colors"
                >
                  {p.n}
                </Link>
              ),
            )}
          </nav>
        </div>
      </header>

      {/* HERO & MEDIA SHOWCASE */}
      <section className="max-w-6xl mx-auto px-6 pt-12 pb-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Main Image */}
            <div className={`group relative rounded-3xl overflow-hidden aspect-[4/3] bg-gradient-to-br from-neutral-900 ${t.mediaTo} border border-gray-900/15 shadow-2xl`}>
              <img
                src={imgSrc}
                alt={`Bubble ${Number(num)}: ${title}`}
                className={`w-full h-full object-cover ${objectPos} transition-transform duration-700 group-hover:scale-105`}
              />
              <div className={`absolute inset-0 bg-gradient-to-t ${t.overlayFrom} via-transparent to-transparent opacity-60`} />

              <div className="absolute top-5 left-5 bg-black/60 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15 text-xs font-mono tracking-wider text-white">
                {`● BATCH ${num} / ${badge}`}
              </div>

              <div className="absolute bottom-5 left-5 right-5 flex justify-between items-end">
                <div>
                  <p className="text-xs font-mono uppercase text-white/70">Custom Media Slot</p>
                  <p className="text-sm font-semibold text-white">{showcase}</p>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded bg-white/15 text-white border border-white/25 backdrop-blur-sm">
                  Customizable
                </span>
              </div>
            </div>

            {/* Secondary Card */}
            <div className="rounded-2xl p-6 bg-gray-900/[0.04] border border-gray-900/10 backdrop-blur-sm flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-lg text-gray-900">{secondary.title}</h4>
                <p className="text-sm text-gray-600 mt-0.5">{secondary.text}</p>
              </div>
              <button className="shrink-0 px-4 py-2 text-xs font-mono uppercase tracking-wider rounded-full bg-gray-900/5 hover:bg-gray-900/10 text-gray-900 transition-colors border border-gray-900/15">
                {secondary.button}
              </button>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${t.bgA15} border ${t.borderA30} ${t.textA} text-xs font-mono uppercase tracking-widest mb-4`}>
                {`Bubble Page #${num}`}
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-gray-900 leading-[1.05]">
                {title}
              </h1>
              <p className={`text-2xl font-mono ${t.textB} mt-3`}>
                {`${price} `}
                <span className="text-xs text-gray-400 font-normal">/ Allocation</span>
              </p>
            </div>

            <p className="text-lg text-gray-700 leading-relaxed font-light">{description}</p>

            {/* Optional Stats / Growth Index */}
            {stats && stats.length > 0 && (
              <div className="border-t border-gray-900/10 pt-6 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500">
                  Growth Index
                </h3>
                <div className="space-y-2">
                  {stats.map((stat) => (
                    <div key={stat.label} className="text-xs font-mono flex items-center justify-between">
                      <span className="text-gray-600">{stat.label}</span>
                      <div className="flex items-center gap-3">
                        <div className="w-28 h-1.5 rounded-full bg-gray-900/10 overflow-hidden">
                          <div className={`h-full bg-gradient-to-r ${t.bar}`} style={{ width: stat.val }} />
                        </div>
                        <span className={`${t.textB} w-10 text-right`}>{stat.val}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Optional Key Highlights */}
            {highlights && highlights.length > 0 && (
              <div className="border-t border-gray-900/10 pt-6 space-y-3">
                <h3 className="text-xs font-mono uppercase tracking-widest text-gray-500">
                  Key Highlights
                </h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  {highlights.map((text, i) => (
                    <li key={text} className="flex items-center gap-2.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${dots[i % dots.length]}`} />
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width Large Video Showcase (YouTube iframe or local/CDN video) */}
        {video && (
          <div className={`w-full rounded-3xl overflow-hidden aspect-video bg-gradient-to-br from-neutral-900 ${t.mediaTo} border border-gray-900/15 shadow-2xl`}>
            {ytEmbed ? (
              <iframe
                src={ytEmbed}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            ) : (
              <video
                src={video}
                poster={videoPoster}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              >
                Your browser does not support the video tag.
              </video>
            )}
          </div>
        )}
      </section>

      {/* EDITORIAL NARRATIVE SECTION */}
      <section className="border-t border-gray-900/10 bg-gray-900/[0.03] py-20 px-6">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <span className={`text-xs font-mono uppercase tracking-widest ${t.textA}`}>
              {narrative.eyebrow}
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-gray-900">{narrative.heading}</h2>
            <p className="text-gray-600 max-w-xl mx-auto text-sm leading-relaxed">{narrative.text}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {narrative.steps.map((s) => (
              <div key={s.n} className="p-6 rounded-2xl bg-gray-900/[0.04] border border-gray-900/10 space-y-3">
                <div className={`text-xl font-mono ${t.textA}`}>{s.n}</div>
                <h3 className="font-display text-lg text-gray-900">{s.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-gray-900/10 py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <Link
            href={prev.href}
            className={`group flex items-center gap-2 text-xs font-mono text-gray-600 ${t.backHover}`}
          >
            <span className="transition-transform group-hover:-translate-x-1">←</span>
            {prev.label}
          </Link>
          <Link
            href={next.href}
            className="group flex items-center gap-3 px-5 py-3 rounded-full bg-gray-900/5 hover:bg-gray-900/10 border border-gray-900/10 text-sm font-mono text-gray-900 transition-all"
          >
            <span>{next.label}</span>
            <span className="transition-transform group-hover:translate-x-1">{next.arrow}</span>
          </Link>
        </div>
      </footer>
    </main>
  );
}