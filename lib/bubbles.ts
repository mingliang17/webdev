export type Bubble = {
  id: number;
  slug: string;
  href: string;
  title: string;
  subtitle?: string;
  tagline?: string;
  description: string;
  image: string;
  videoUrl?: string;
  features?: string[];
  price?: string;
};

export const bubbles: Bubble[] = [
  {
    id: 1,
    slug: "nifashion",
    href: "/pages/nifashion",
    title: "NI Fashion",
    subtitle: "Negative Ion Clothing and Bedding Series \n 负离子衣物和寝具系例",
    description:
      "Fully customizable standalone page for Bubble 1. Customize app/pages/nifashion/page.tsx directly to build your unique layout, story, and interactive components.",
    image: "/images/ni_fashion/2.jpeg",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-fresh-water-splashing-in-slow-motion-23741-large.mp4",
    features: ["Cold-pressed yuzu extract", "Zero artificial sugars", "Live probiotic cultures"],
    price: "$48.00",
  },
  {
    id: 2,
    slug: "ehealthy",
    href: "/pages/ehealthy",
    title: "eHealthy",
    subtitle: "Full plant-based nutritional foods \n 全科植物性营养食品",
    tagline: "Soft peach flesh rounded out with a whisper of botanical rose.",
    description:
      "Fully customizable standalone page for Bubble 2. Customize app/pages/ehealthy/page.tsx directly to build your unique layout, story, and interactive components.",
    image: "/images/bubbles/bubble_2.png",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-pouring-red-wine-into-a-glass-41484-large.mp4",
    features: ["Organic peach puree", "Delicate floral rose notes", "Naturally carbonated fizz"],
    price: "$44.00",
  },
  {
    id: 3,
    slug: "snowlotus",
    href: "/pages/snowlotus",
    title: "Snow Lotus ",
    subtitle: "Nourishing Pad & Skincare Products \n 雪莲养护贴 & 护肤品",
    tagline: "Dragonfruit sweetness meeting fermented tea's sharp edge and rare snow lotus botanicals.",
    description:
      "Fully customizable standalone page for Bubble 3. Customize app/pages/snowlotus/page.tsx directly to build your unique layout, story, and interactive components.",
    image: "/images/bubbles/bubble_3.jpeg",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-transparent-glass-with-water-and-ice-cubes-42861-large.mp4",
    features: ["Exotic dragonfruit blend", "Antioxidant-rich infusion", "Small-batch fermented"],
    price: "$46.00",
  },
  {
    id: 4,
    slug: "uslandreseller",
    href: "/pages/uslandreseller",
    title: "US Pre-Development Land",
    subtitle: "TX, AZ, GA, NC, DC, TN, CA & FL Land Corridors",
    tagline: "Pre-development land positioned in the path of US growth.",
    description:
      "Pre-development land parcels strategically located in the path of residential, commercial, and infrastructure growth across Texas, Arizona, Georgia, North Carolina, Washington D.C., Tennessee, California, and Florida.",
    image: "/images/bubbles/bubble_4.jpeg",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-fresh-water-splashing-in-slow-motion-23741-large.mp4",
    features: ["Sun Belt & metro-edge corridors", "Pre-development acreage", "8-market US coverage"],
    price: "Direct Allocation",
  },
  {
    id: 5,
    slug: "embroidery",
    href: "/pages/embroidery",
    title: "Chinese Folk Embroidery",
    subtitle: "中国民间刺绣",
    tagline: "Sun-ripened Alphonso mango with a velvety texture and perfumed finish.",
    description:
      "Fully customizable standalone page for Bubble 5. Customize app/pages/embroidery/page.tsx directly to build your unique layout, story, and interactive components.",
    image: "/images/bubbles/bubble_5.jpeg",
    videoUrl: "https://assets.mixkit.co/videos/preview/mixkit-pouring-red-wine-into-a-glass-41484-large.mp4",
    features: ["Sun-ripened Alphonso mango", "Smooth, velvety texture", "Zero artificial preservatives"],
    price: "$50.00",
  },
];