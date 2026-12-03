import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/site/brandMark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Apple touch icon: the gradient "C" logo on paper. */
export default function AppleIcon() {
  return new ImageResponse(<BrandMark size={180} />, size);
}
