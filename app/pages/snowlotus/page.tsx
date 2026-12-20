import type { Metadata } from "next";
import BubblePage, { type BubbleContent } from "@/components/BubblePage";

export const metadata: Metadata = {
  title: "Snow Lotus Care Patch | 金天国际雪莲养护贴",
  description:
    "Jintian International's Snow Lotus Care Patch (雪莲养护贴) — herbal-based daily intimate care for both men and women in Singapore's hot and humid climate. 金天国际，让生命充满活力。",
};

const content: BubbleContent = {
  slug: "snowlotus",
  num: "03",
  image: "/images/bubbles/bubble_3.jpeg",
  video: "https://www.youtube.com/embed/eoYAJYSrdIE",
  title: "Snow Lotus Care Patch",
  badge: "雪莲养护贴 • DAILY CARE",
  showcase: "Tianshan Snow Lotus Herbal Care",
  secondary: {
    title: "金天国际，让生命充满活力",
    text: "Jintian International — infusing your life with vitality.",
    button: "Learn More ↗",
  },
  price: "Daily Care",
  description:
    "在新加坡炎热潮湿的天气下，无论是通勤、久坐办公、长时间开车还是运动出汗，私密部位的干爽与舒适都是日常关注。金天国际雪莲养护贴以天山雪莲等植物成分为特色，贴于内裤内侧，不分男女，让草本养护轻松融入工作、居家和出行。In Singapore's hot and humid climate, Jintian International's Snow Lotus Care Patch integrates Tianshan snow lotus botanicals into a simple, convenient daily routine for both men and women.",
  narrative: {
    eyebrow: "三期养护理念 • Three-Stage Care Philosophy",
    heading: "洁净 · 养源 · 活力",
    text: "关爱自己，不分男女，也不应被忙碌忽略。配合日常清洁与及时更换，按产品指引循序使用，让个人护理成为品质生活的习惯。Use as directed alongside daily hygiene and timely replacement to make self-care a lasting habit.",
    steps: [
      {
        n: "01 / 洁净 Cleansing",
        title: "Daily Freshness & Hygiene",
        text: "应对新加坡闷热潮湿、久坐与出汗后的护理需求，帮助维持日常干爽与舒适。Addresses heat, humidity, prolonged sitting, and perspiration for everyday freshness.",
        color: "text-gray-800",
      },
      {
        n: "02 / 养源 Nourishing",
        title: "Herbal Botanical Care",
        text: "以天山雪莲等植物成分为特色，将草本养护理念融入贴身日常护理。Incorporates Tianshan snow lotus and botanical ingredients into gentle, everyday care.",
        color: "text-gray-600",
      },
      {
        n: "03 / 活力 Revitalizing",
        title: "Infusing Life with Vitality",
        text: "从每天的一份细致呵护开始，让关爱自己融入工作、居家和出行的生活节奏。金天国际，让生命充满活力。Turn daily self-care into a habit that elevates your quality of life.",
        color: "text-gray-500",
      },
    ],
  },
  prev: { href: "/pages/ehealthy", label: "Previous: Bubble 2 (eHealthy)" },
  next: { href: "/pages/uslandreseller", label: "Jump to Bubble 4: US Pre-Development Land", arrow: "→" },
};

export default function BubbleThreePage() {
  return <BubblePage {...content} />;
}