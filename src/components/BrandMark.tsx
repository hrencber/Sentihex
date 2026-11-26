import { BRAND_MARK_CIRCLES } from "@/components/brand-mark-paths";

/**
 * Kurumsal logo işareti (yazısız damla). Rengi `currentColor` ile gelir:
 * mavi zeminde `text-white`, açık zeminde `text-blue-600` (kurumsal mavi) kullanın.
 */
export default function BrandMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {BRAND_MARK_CIRCLES.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} />
      ))}
    </svg>
  );
}
