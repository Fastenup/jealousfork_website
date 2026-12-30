// Empty slot Kian fills with a points line. Renders nothing unless the server turned loyalty on for this site.
export function KianPointsLine({ context }: { context: "cart" | "checkout" }) {
  const slug = (window as { __KIAN_LOYALTY__?: string }).__KIAN_LOYALTY__;
  return slug ? <p data-kian-points={slug} data-kian-context={context} hidden /> : null;
}
