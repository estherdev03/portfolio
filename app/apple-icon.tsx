import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/BrandMark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Apple touch icon: the "E" on the Contact button gradient. */
export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={180} />, size);
}
