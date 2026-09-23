/** Run from frontend: node --import tsx scripts/render-onchain-social-image.tsx
 * Compose the existing game art into a static, crawler-friendly share image.
 * Keep the image chain-neutral so it also works on other EVM deployments.
 */
import { writeFile } from "node:fs/promises";
import { ImageResponse } from "next/og";
import sharp from "sharp";

async function main() {
  const [art, logo] = await Promise.all([
    sharp("public/assets/delveworn-tier2-party-hero.webp").resize(760, 630, { fit: "cover" }).png().toBuffer(),
    sharp("public/assets/delveworn-logo-v1.png").resize(520).png().toBuffer(),
  ]);

  const response = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#100c15", color: "#f4e9d5", fontFamily: "sans-serif" }}>
      {/* next/og renders these embedded assets directly; next/image is not used. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/png;base64,${art.toString("base64")}`} alt="" width={760} height={630} style={{ position: "absolute", right: 0, top: 0 }} />
      <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, background: "linear-gradient(90deg, #100c15 0%, #100c15 35%, rgba(16,12,21,0.88) 43%, rgba(16,12,21,0.15) 67%, rgba(16,12,21,0) 100%)" }} />
      <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, background: "linear-gradient(0deg, rgba(9,7,12,0.9) 0%, rgba(9,7,12,0) 30%)" }} />
      <div style={{ position: "absolute", left: 28, top: 28, right: 28, bottom: 28, border: "1px solid rgba(203,164,102,0.45)" }} />
      <div style={{ display: "flex", flexDirection: "column", width: 620, padding: "58px 0 0 62px" }}>
        <div style={{ fontSize: 20, letterSpacing: "0.22em", color: "#c4adf0" }}>LIVE TESTNET ADVENTURE</div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/png;base64,${logo.toString("base64")}`} alt="Delveworn" width={520} height={173} style={{ marginLeft: -7, marginTop: 13 }} />
        <div style={{ fontSize: 50, fontWeight: 700, marginTop: 0, letterSpacing: "-0.03em" }}>ONCHAIN DUNGEON</div>
        <div style={{ fontSize: 27, color: "#d1c5b4", marginTop: 18 }}>Every move leaves a trace.</div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 38 }}>
          <div style={{ width: 5, height: 43, background: "#c4adf0", marginRight: 17 }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 21, fontWeight: 700, color: "#dcc6ff" }}>VERIFIABLE RANDOMNESS · VRF</div>
            <div style={{ fontSize: 19, color: "#b9acbd", marginTop: 5 }}>Gameplay recorded onchain</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 62, bottom: 54, fontSize: 20, letterSpacing: "0.04em", color: "#d0a76a" }}>delveworn.app/onchain</div>
    </div>,
    { width: 1200, height: 630 },
  );

  const image = Buffer.from(await response.arrayBuffer());
  await writeFile("app/onchain/opengraph-image.png", image);
  console.log(`Wrote onchain share image: 1200 × 630, ${Math.round(image.length / 1024)} KiB`);
}

void main();
