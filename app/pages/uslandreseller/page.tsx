import type { Metadata } from "next";
import BubblePage, { type BubbleContent, type BubbleTheme } from "@/components/BubblePage";

export const metadata: Metadata = {
  title: "US Pre-Development Land | Path of Growth Corridors",
  description:
    "Pre-development land opportunities positioned in the path of growth across Texas, Arizona, Georgia, North Carolina, Washington D.C., Tennessee, California, and Florida.",
};

const theme: BubbleTheme = {
  bg: "bg-[#0D1814]",
  bg80: "bg-[#0D1814]/80",
  selection: "selection:bg-[#4FCB8F] selection:text-[#0D1814]",
  backHover: "hover:text-[#4FCB8F]",
  navActive: "bg-[#4FCB8F] text-[#0D1814]",
  mediaTo: "to-[#1B2922]",
  overlayFrom: "from-[#0D1814]/85",
  textA: "text-[#4FCB8F]",
  textB: "text-[#D4AF37]",
  bgA10: "bg-[#4FCB8F]/10",
  bgA15: "bg-[#4FCB8F]/15",
  bgA20: "bg-[#4FCB8F]/20",
  borderA20: "border-[#4FCB8F]/20",
  borderA30: "border-[#4FCB8F]/30",
  dotA: "bg-[#4FCB8F]",
  dotB: "bg-[#D4AF37]",
  bar: "from-[#4FCB8F] to-[#D4AF37]",
  cta: "bg-[#4FCB8F] hover:bg-[#5cd89c] text-[#0D1814]",
  ctaShadow: "shadow-[#4FCB8F]/25",
};

const content: BubbleContent = {
  slug: "uslandreseller",
  num: "04",
  image: "/images/bubbles/bubble_4.jpeg",
  imagePosition: "object-[50%_75%]",
  title: "US Pre-Development Land",
  badge: "PATH OF GROWTH",
  showcase: "High-Growth US Land Corridors",
  secondary: {
    title: "Strategic Target Markets",
    text: "Positioned ahead of urban expansion across Texas, Arizona, Georgia, North Carolina, Washington D.C., Tennessee, California, and Florida.",
    button: "View Markets ↗",
  },
  price: "Direct Allocation",
  description:
    "Raw and pre-development land parcels strategically located in the path of residential, commercial, and infrastructure growth across eight high-demand US markets.",
  stats: [
    { label: "Texas & Arizona", val: "92%" },
    { label: "Florida & Georgia", val: "90%" },
    { label: "North Carolina & Tennessee", val: "82%" },
    { label: "California & Washington D.C.", val: "88%" },
  ],
  highlights: [
    "Texas, Arizona & Florida — rapid population and suburban expansion corridors",
    "Georgia, North Carolina & Tennessee — booming logistics and Sun Belt growth hubs",
    "California & Washington D.C. — supply-constrained metro-edge infill markets",
  ],
  action: { href: "/pages/embroidery", label: "Next →" },
  narrative: {
    eyebrow: "Land Acquisition Strategy",
    heading: "Positioned Ahead of Infrastructure",
    text: "Acquiring unentitled and pre-development acreage before major residential, commercial, and transit expansions drive land values higher.",
    steps: [
      {
        n: "01 / Southwest & West",
        title: "Texas, Arizona & California",
        text: "Targeting outward expansion corridors near major metros, highway interchanges, and utility extensions across TX, AZ, and CA.",
        color: theme.textA,
      },
      {
        n: "02 / Southeast Growth",
        title: "Florida, Georgia, NC & TN",
        text: "Focused on high-inflow Sun Belt counties benefiting from new housing subdivisions, job centers, and commercial corridors.",
        color: theme.textB,
      },
      {
        n: "03 / Mid-Atlantic",
        title: "Washington D.C. Metro",
        text: "Selective commuter-belt parcels positioned along expanding transit and suburban development boundaries surrounding the capital.",
        color: "text-[#FBF1DE]",
      },
    ],
  },
  prev: { href: "/pages/snowlotus", label: "Previous Page" },
  next: { href: "/pages/embroidery", label: "Next Page", arrow: "→" },
};

export default function USLandResellerPage() {
  return <BubblePage theme={theme} {...content} />;
}