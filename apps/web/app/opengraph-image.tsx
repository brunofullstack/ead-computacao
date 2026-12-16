import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name}: estude Ciência da Computação em português, de graça`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#1e3a8a",
        color: "white",
      }}
    >
      <div style={{ fontSize: 40 }}>{site.name}</div>
      <div style={{ fontSize: 84, lineHeight: 1.1 }}>
        Estude Ciência da Computação em português, de graça
      </div>
    </div>,
    size,
  );
}
