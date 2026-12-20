import type { Metadata } from "next";
import BubblePage, { type BubbleContent, type BubbleTheme } from "@/components/BubblePage";

export const metadata: Metadata = {
  title: "Chinese Folk Art & Embroidery | 中國民間藝術・中國民間刺繡",
  description:
    "Private collection of Chinese Folk Embroidery (中國民間刺繡). Each piece is unique in design with no duplicates — 私人的收藏，每一件收藏品都是獨一無二的設計，沒有重復。",
};

const theme: BubbleTheme = {
  bg: "bg-[#18130D]",
  bg80: "bg-[#18130D]/80",
  selection: "selection:bg-[#D4AF37] selection:text-[#18130D]",
  backHover: "hover:text-[#D4AF37]",
  navActive: "bg-[#D4AF37] text-[#18130D]",
  mediaTo: "to-[#2A1E11]",
  overlayFrom: "from-[#18130D]/85",
  textA: "text-[#C94A38]",
  textB: "text-[#D4AF37]",
  bgA10: "bg-[#C94A38]/10",
  bgA15: "bg-[#C94A38]/15",
  bgA20: "bg-[#C94A38]/20",
  borderA20: "border-[#C94A38]/20",
  borderA30: "border-[#C94A38]/30",
  dotA: "bg-[#C94A38]",
  dotB: "bg-[#D4AF37]",
  bar: "from-[#D4AF37] to-[#C94A38]",
  cta: "bg-[#C94A38] hover:bg-[#d85745] text-[#FBF1DE]",
  ctaShadow: "shadow-[#C94A38]/25",
};

const content: BubbleContent = {
  slug: "embroidery",
  num: "05",
  image: "/images/bubbles/bubble_5.jpeg",
  title: "Chinese Folk Embroidery",
  badge: "PRIVATE COLLECTION • 私人收藏",
  showcase: "Chinese Folk Arts 中國民間藝術",
  secondary: {
    title: "One-of-a-Kind Archive",
    text: "私人的收藏，每一件收藏品都是獨一無二的設計，沒有重復。",
    button: "View Collection ↗",
  },
  price: "One of One",
  description:
    "Chinese Folk Arts (中國民間藝術) — a private collection of Chinese Folk Embroidery (中國民間刺繡). Each piece features an individual, unique design with no duplicates.",
  highlights: [
    "1.) 帽尾 Hat Flap  •  2.) 枕頭片 Pillow Ends",
    "3.) 裙擺 Skirt Panel  •  4.) 耳套 Earmuffs",
    "5.) 袖邊 Sleeve Border  •  6.) 粉撲 Powder Puff",
  ],
  action: { href: "/pages/nifashion", label: "Back to Bubble 01 ↺" },
  narrative: {
    eyebrow: "中國服飾碎片和配件 • Clothing Fragments & Accessories",
    heading: "Chinese Clothing Fragments & Accessories",
    text: "私人的收藏，每一件收藏品都是獨一無二的設計，沒有重復。Individual unique designs, no duplicates.",
    steps: [
      {
        n: "01 & 02",
        title: "帽尾 Hat Flap & 枕頭片 Pillow Ends",
        text: "Embroidered hat flaps (帽尾) and decorative pillow ends (枕頭片) showcasing distinct motifs and traditional needlework.",
        color: theme.textB,
      },
      {
        n: "03 & 04",
        title: "裙擺 Skirt Panel & 耳套 Earmuffs",
        text: "Ornate skirt panels (裙擺) and winter earmuffs (耳套), each individually crafted with no duplicate designs.",
        color: theme.textA,
      },
      {
        n: "05 & 06",
        title: "袖邊 Sleeve Border & 粉撲 Powder Puff",
        text: "Intricate embroidered sleeve borders (袖邊) and delicate powder puffs (粉撲) from the private folk art archive.",
        color: "text-[#FBF1DE]",
      },
    ],
  },
  prev: { href: "/pages/uslandreseller", label: "Previous: Bubble 4 (US Pre-Development Land)" },
  next: { href: "/pages/nifashion", label: "Cycle to Bubble 1: NI Fashion", arrow: "↻" },
};

export default function BubbleFivePage() {
  return <BubblePage theme={theme} {...content} />;
}