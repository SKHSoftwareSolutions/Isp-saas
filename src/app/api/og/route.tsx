import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { z } from "zod";

export const runtime = "edge";

const ogParamsSchema = z.object({
  title: z.string().trim().min(1).max(100).default("Rabta"),
  subtitle: z.string().trim().min(1).max(150).default("ISP billing, clients & WhatsApp reminders"),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = ogParamsSchema.safeParse({
    title: searchParams.get("title") ?? undefined,
    subtitle: searchParams.get("subtitle") ?? undefined,
  });
  const { title, subtitle } = parsed.success ? parsed.data : ogParamsSchema.parse({});

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(120deg, #0A453F 0%, #0E5E56 70%)",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "20px",
            background: "rgba(255,255,255,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "36px",
            fontWeight: 700,
            color: "white",
            marginBottom: "40px",
          }}
        >
          R
        </div>
        <div style={{ display: "flex", fontSize: "64px", fontWeight: 700, color: "white", lineHeight: 1.1 }}>
          {title}
        </div>
        <div style={{ display: "flex", fontSize: "28px", color: "rgba(255,255,255,0.8)", marginTop: "20px" }}>
          {subtitle}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
