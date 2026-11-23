export default function Mark({ height = 34 }: { height?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo-mark.png" alt="" aria-hidden="true" height={height} width={Math.round(height * 1.41)} style={{ height, width: "auto" }} />;
}
