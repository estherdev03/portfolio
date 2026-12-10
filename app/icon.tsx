import { ImageResponse } from "next/og";
import { BrandMark } from "@/components/BrandMark";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Favicon: the "E" on the Contact button gradient. */
export default function Icon() {
  return new ImageResponse(<BrandMark size={64} />, size);
}
