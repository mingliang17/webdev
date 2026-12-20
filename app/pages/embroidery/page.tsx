import type { Metadata } from "next";
import BubblePage, { type BubbleContent, type BubbleTheme } from "@/components/BubblePage";

export const metadata: Metadata = {
  title: "Bubble 5: Mango Sunset | Solstice Craft Ferments",
  description:
    "Sun-ripened Alphonso mango with a velvety texture and perfumed finish. Fully independent page for Bubble 5.",
};

const theme: BubbleTheme = {
  bg: "bg-[#18130D]",
  bg80: "bg-[#18130D]/80",
  selection: "selection:bg-[#FFA94D] selection:text-[#18130D]",
  backHover: "hover:text-[#FFA94D]",
  navActive: "bg-[#FFA94D] text-[#18130D]",
  mediaTo: "to-[#2A1E11]",
  overlayFrom: "from-[#18130D]/85",
  textA: "text-[#FFA94D]",
  textB: "text-[#FFD37A]",
  bgA10: "bg-[#FFA94D]/10",
  bgA15: "bg-[#FFA94D]/15",
  bgA20: "bg-[#FFA94D]/20",
  borderA20: "border-[#FFA94D]/20",
  borderA30: "border-[#FFA94D]/30",
  dotA: "bg-[#FFA94D]",
  dotB: "bg-[#FFD37A]",
  bar: "from-[#FFD37A] to-[#FFA94D]",
  cta: "bg-[#FFA94D] hover:bg-[#ffb564] text-[#18130D]",
  ctaShadow: "shadow-[#FFA94D]/25",
};

const content: BubbleContent = {
  slug: "embroidery",
  num: "05",
  title: "Mango Sunset",
  badge: "GOLDEN HOUR RESERVE",
  showcase: "Alphonso Mango Sunset Showcase",
  secondary: {
    title: "Sun-Ripened Alphonso Harvest",
    text: "Single-estate Indian Alphonso mangoes, revered for saffron-scented aromatics and rich nectar body.",
    button: "Harvest Details ↗",
  },
  price: "$50.00",
  description:
    "Sun-ripe mango with a velvety texture and perfumed finish. The closest thing in our cellar to a golden tropical soda — without the sugar crash.",
  stats: [
    { label: "Golden Sweetness", val: "88%" },
    { label: "Velvety Body", val: "94%" },
    { label: "Perfumed Aromatics", val: "91%" },
    { label: "Effervescent Spark", val: "62%" },
  ],
  highlights: [
    "Pure single-origin Alphonso mango nectar",
    "Madagascar vanilla pod cold infusion",
    "Rich in natural beta-carotene and digestive prebiotics",
  ],
  action: { href: "/pages/nifashion", label: "Back to Bubble 01 ↺" },
  narrative: {
    eyebrow: "Tropical Opulence",
    heading: "The Golden Hour of Solstice 05",
    text: "Capturing the nostalgic warmth of late summer sunsets with luxurious fruit viscosity.",
    steps: [
      {
        n: "01 / Selection",
        title: "King of Mangoes",
        text: "Ratnagiri Alphonso mangoes, known for their golden hue and intense floral sweetness.",
        color: theme.textB,
      },
      {
        n: "02 / Conditioning",
        title: "Slow Mellowing",
        text: "Aged with whole split vanilla beans to round off natural fruit acidity into silky smoothness.",
        color: theme.textA,
      },
      {
        n: "03 / Texture",
        title: "Probiotic Nectar",
        text: "Dense in living cultures yet clean-drinking, leaving a sun-drenched tropical memory.",
        color: "text-[#FBF1DE]",
      },
    ],
  },
  prev: { href: "/pages/uslandreseller", label: "Previous: Bubble 4 (Watermelon Fizz)" },
  next: { href: "/pages/nifashion", label: "Cycle to Bubble 1: Citrus Bloom", arrow: "↻" },
};

export default function BubbleFivePage() {
  return <BubblePage theme={theme} {...content} />;
}
