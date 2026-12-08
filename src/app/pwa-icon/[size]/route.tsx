import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

const ALLOWED_SIZES = [192, 512] as const;

export function generateStaticParams() {
  return ALLOWED_SIZES.map((size) => ({ size: String(size) }));
}

async function getLogoDataUrl(): Promise<string | null> {
  try {
    const filePath = path.join(process.cwd(), "public", "logo.png");
    const buffer = await readFile(filePath);
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> }
) {
  const { size } = await params;
  const px = ALLOWED_SIZES.includes(Number(size) as 192 | 512)
    ? Number(size)
    : 512;

  const logo = await getLogoDataUrl();
  const padding = px * 0.12;
  const inner = px - padding * 2;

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
        }}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt="Go.Windy"
            width={inner}
            height={inner}
            style={{ objectFit: "contain" }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#d4f56a",
              fontSize: px * 0.42,
              fontWeight: 700,
              fontFamily: "sans-serif",
            }}
          >
            K
          </div>
        )}
      </div>
    ),
    { width: px, height: px }
  );
}
