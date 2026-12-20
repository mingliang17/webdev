import type { Metadata } from "next";
import BubblePage, { type BubbleContent, type BubbleTheme } from "@/components/BubblePage";

export const metadata: Metadata = {
  title: "Bubble 4: Watermelon Fizz | Solstice Craft Ferments",
  description:
    "Juicy summer watermelon with crisp lime sparkle and revitalizing minerals. Fully independent page for Bubble 4.",
};

const theme: BubbleTheme = {
  bg: "bg-[#0D1814]",
  bg80: "bg-[#0D1814]/80",
  selection: "selection:bg-[#FF4E6E] selection:text-white",
  backHover: "hover:text-[#FF4E6E]",
  navActive: "bg-[#FF4E6E] text-white",
  mediaTo: "to-[#1B2922]",
  overlayFrom: "from-[#0D1814]/85",
  textA: "text-[#FF4E6E]",
  textB: "text-[#4FCB8F]",
  bgA10: "bg-[#FF4E6E]/10",
  bgA15: "bg-[#FF4E6E]/15",
  bgA20: "bg-[#FF4E6E]/20",
  borderA20: "border-[#FF4E6E]/20",
  borderA30: "border-[#FF4E6E]/30",
  dotA: "bg-[#FF4E6E]",
  dotB: "bg-[#4FCB8F]",
  bar: "from-[#FF4E6E] to-[#4FCB8F]",
  cta: "bg-[#FF4E6E] hover:bg-[#ff5d7b] text-white",
  ctaShadow: "shadow-[#FF4E6E]/25",
};

const content: BubbleContent = {
  slug: "uslandreseller",
  num: "04",
  title: "Watermelon Fizz",
  badge: "SUMMER CRISP",
  showcase: "Crisp Watermelon Fizz Photography",
  secondary: {
    title: "Hydration Electrolytes & Mineral Salt",
    text: "Natural potassium and cold-extracted melon juice designed for effortless hydration.",
    button: "View Electrolytes ↗",
  },
  price: "$42.00",
  description:
    "Juicy watermelon, barely-there residual sweetness, and an effervescent champagne fizz that does all the refreshing heavy lifting.",
  stats: [
    { label: "Crisp Refreshment", val: "98%" },
    { label: "Sparkling Effervescence", val: "90%" },
    { label: "Juicy Melon Aroma", val: "84%" },
    { label: "Subtle Lime Rind", val: "42%" },
  ],
  highlights: [
    "100% cold-pressed organic heirloom watermelon",
    "A hint of Persian lime zest & pink sea salt",
    "Ultra-low calorie (only 14 kcal per can)",
  ],
  action: { href: "/pages/embroidery", label: "Next: Bubble 05 →" },
  narrative: {
    eyebrow: "Pure Summer Quench",
    heading: "The Chemistry of Solstice 04",
    text: "Engineered to beat midday heatwaves with crisp, unadulterated botanical hydration.",
    steps: [
      {
        n: "01 / Pressing",
        title: "Hydraulic Cold Extract",
        text: "Slow-crushed melon heart retaining complete cell vitality and crisp, clear sweetness.",
        color: theme.textA,
      },
      {
        n: "02 / Sparkle",
        title: "Natural Champagne Carbonation",
        text: "Secondary bottle conditioning produces ultra-fine bubbles that feel crisp without heavy bloating.",
        color: theme.textB,
      },
      {
        n: "03 / Minerals",
        title: "Electrolyte Balance",
        text: "Naturally packed with L-citrulline and bioavailable potassium for rapid cell rehydration.",
        color: "text-[#FBF1DE]",
      },
    ],
  },
  prev: { href: "/pages/snowlotus", label: "Previous: Bubble 3 (Dragon Bloom)" },
  next: { href: "/pages/embroidery", label: "Jump to Bubble 5: Mango Sunset", arrow: "→" },
};

export default function BubbleFourPage() {
  return <BubblePage theme={theme} {...content} />;
}
