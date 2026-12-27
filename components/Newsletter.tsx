"use client";

import { useState } from "react";

const marqueeItems = [
  "NI Fashion",
  "eHealthy",
  "Snow Lotus",
  "US Land Reseller",
  "Chinese Folk Embroidery",
];

export default function Newsletter() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <section className="relative min-h-[100svh] flex flex-col bg-[linear-gradient(160deg,var(--color-cream)_20%,#FFD3DF_60%,#FFA9C6)] text-black overflow-hidden pt-28">
      <div className="absolute w-[420px] h-[420px] rounded-full blur-[70px] opacity-45 -top-24 -left-20 bg-guava animate-drift [animation-duration:20s]" />
      <div className="absolute w-[380px] h-[380px] rounded-full blur-[70px] opacity-45 -bottom-30 -right-16 bg-lime animate-drift [animation-duration:20s] [animation-delay:-6s]" />

      {/* add further Contact content inside this wrapper */}
      <div className="relative z-2 flex-1 flex flex-col justify-center pb-22">
      <div className="w-full mx-auto text-center px-8">
        <div className="thickeyebrow text-gray-700 opacity-100!">Creating wealth builds financial freedom.</div>
        <div className="thickeyebrow text-gray-500 opacity-100!">Good health brings happiness and energy.</div>
         <div className="thickeyebrow text-gray-700 opacity-100!">Together they develop a successful and fulfilling life.</div>
        

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex gap-2.5 max-w-[420px] mx-auto flex-wrap justify-center mt-6"
        >
          <input
            type="email"
            required
            placeholder="you@email.com"
            className="flex-1 min-w-55 px-4.5 py-3.5 rounded-full border border-black/35 bg-white/50 text-black text-sm outline-none placeholder:text-black/50 transition-colors duration-300 ease-brand focus:border-citrus focus:bg-white/80"
          />
          <button
            type="submit"
            className="px-6 py-3.5 rounded-full bg-citrus text-black font-semibold text-sm transition-transform duration-300 ease-brand hover:-translate-y-0.5 hover:scale-102"
          >
            {submitted ? "Submitted ✓" : "Sign up"}
          </button>
        </form>
      </div>
      </div>

      <div className="relative z-2 overflow-hidden border-y border-black/15 py-4">
        <div className="flex gap-10 whitespace-nowrap w-max animate-marquee">
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span
              key={i}
              className="font-display font-bold text-[15px] flex items-center gap-10 after:content-['◆'] after:text-citrus after:text-[10px]"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <footer className="relative z-2 w-full max-w-[1180px] mx-auto px-8 border-t border-black/15 py-6.5 flex justify-between items-center flex-wrap gap-3 text-[12.5px] text-black">
        <span>© 2026 Bepearls Enterprise</span>
        <div className="flex gap-4.5">
          <a href="#" className="hover:underline">Instagram</a>
          <a href="#" className="hover:underline">TikTok</a>
          <a href="#contact" className="hover:underline">Contact</a>
        </div>
      </footer>
    </section>
  );
}
