import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/site/brandMark";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Favicon: the gradient "C" logo on paper. */
export default function Icon() {
  return new ImageResponse(<BrandMark size={64} />, size);
}
