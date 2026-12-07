import { ImageResponse } from "next/og";

const ALLOWED_SIZES = [192, 512] as const;

export function generateStaticParams() {
  return ALLOWED_SIZES.map((size) => ({ size: String(size) }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> }
) {
  const { size } = await params;
  const px = ALLOWED_SIZES.includes(Number(size) as 192 | 512)
    ? Number(size)
    : 512;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1b4332",
          color: "#d4f56a",
          fontSize: px * 0.42,
          fontWeight: 700,
          fontFamily: "sans-serif",
          borderRadius: px * 0.18,
        }}
      >
        K
      </div>
    ),
    { width: px, height: px }
  );
}
