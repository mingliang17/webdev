import type { Metadata } from "next";
import BubblePage, { type BubbleContent, type BubbleTheme } from "@/components/BubblePage";

export const metadata: Metadata = {
  title: "Bubble 3: Dragon Bloom Tropical | Solstice Craft Ferments",
  description:
    "Dragonfruit sweetness meeting fermented tea's sharp edge and rare snow lotus botanicals. Fully independent page for Bubble 3.",
};

const theme: BubbleTheme = {
  bg: "bg-[#0E121B]",
  bg80: "bg-[#0E121B]/80",
  selection: "selection:bg-[#D946EF] selection:text-white",
  backHover: "hover:text-[#D946EF]",
  navActive: "bg-[#D946EF] text-white",
  mediaTo: "to-[#19192C]",
  overlayFrom: "from-[#0E121B]/85",
  textA: "text-[#D946EF]",
  textB: "text-[#C6E23D]",
  bgA10: "bg-[#D946EF]/10",
  bgA15: "bg-[#D946EF]/15",
  bgA20: "bg-[#D946EF]/20",
  borderA20: "border-[#D946EF]/20",
  borderA30: "border-[#D946EF]/30",
  dotA: "bg-[#D946EF]",
  dotB: "bg-[#C6E23D]",
  bar: "from-[#D946EF] to-[#C6E23D]",
  cta: "bg-[#D946EF] hover:bg-[#e05af4] text-white",
  ctaShadow: "shadow-[#D946EF]/25",
};

const content: BubbleContent = {
  slug: "snowlotus",
  num: "03",
  title: "Dragon Bloom Tropical",
  badge: "ALPINE SNOW LOTUS",
  showcase: "Tianshan Flora & Botanical Bloom",
  secondary: {
    title: "Wild Mountain Fermentation",
    text: "Infused with high-elevation Saussurea involucrata and rich dragonfruit pigment.",
    button: "Inspect Batch ↗",
  },
  price: "$46.00",
  description:
    "Dragonfruit sweetness meeting fermented tea's tart, mysterious edge. Tropical, vivid, and fortified with alpine glacial botanicals.",
  stats: [
    { label: "Tropical Radiance", val: "95%" },
    { label: "Antioxidant Density", val: "91%" },
    { label: "Fermentation Zing", val: "75%" },
    { label: "Earth & Alpine Depth", val: "68%" },
  ],
  highlights: [
    "Wild crimson dragonfruit reduction",
    "Saussurea alpine snow flower botanical extract",
    "Polyphenol-dense raw fermentation",
  ],
  action: { href: "/pages/uslandreseller", label: "Next: Bubble 04 →" },
  narrative: {
    eyebrow: "Alpine Botanicals",
    heading: "The High-Mountain Enigma of Solstice 03",
    text: "Merging deep equatorial fruit intensity with flora thriving above 4,000 meters snow lines.",
    steps: [
      {
        n: "01 / Flora",
        title: "Snow Peak Resilience",
        text: "Alpine botanicals harvested under strict ecological limits, infusing bio-active flavonoid resilience.",
        color: theme.textA,
      },
      {
        n: "02 / Crimson",
        title: "Deep Magenta Hues",
        text: "Natural betalain pigments from whole sun-grown dragonfruit create an electric hue with zero dyes.",
        color: theme.textB,
      },
      {
        n: "03 / Complexity",
        title: "Layered Tannins",
        text: "Fermented aged pu'erh tea creates a profound structural backbone that lingers on the palate.",
        color: "text-[#FBF1DE]",
      },
    ],
  },
  prev: { href: "/pages/ehealthy", label: "Previous: Bubble 2 (Rose Peach Wave)" },
  next: { href: "/pages/uslandreseller", label: "Jump to Bubble 4: Watermelon Fizz", arrow: "→" },
};

export default function BubbleThreePage() {
  return <BubblePage theme={theme} {...content} />;
}
