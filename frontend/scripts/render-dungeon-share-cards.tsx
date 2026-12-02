// Run from frontend with: node --import tsx scripts/render-dungeon-share-cards.tsx
/* eslint-disable @next/next/no-img-element -- ImageResponse embeds local artwork offline. */
import React from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";

const width = 1200;
const height = 630;

async function renderCard(artFile: string, destination: string, weekly: boolean) {
  const [art, logo] = await Promise.all([
    sharp(artFile).resize(960, height, { fit: "cover" }).png().toBuffer(),
    sharp("public/assets/delveworn-logo-v1.png").trim().resize(600).png().toBuffer(),
  ]);
  const logoSize = await sharp(logo).metadata();
  const response = new ImageResponse(
    <div style={{ display: "flex", width, height, background: "#130e12", color: "#fff0d5" }}>
      <img alt="" src={`data:image/png;base64,${art.toString("base64")}`} width={960} height={height}
        style={{ position: "absolute", right: -32, top: 0 }} />
      <div style={{ position: "absolute", top: 0, left: 0, width, height, background: "linear-gradient(90deg, #130e12 0%, #170f13 21%, rgba(22,14,17,0.95) 36%, rgba(22,14,17,0.50) 53%, rgba(22,14,17,0) 66%)" }} />
      <div style={{ position: "absolute", top: 0, left: 0, width, height, background: "linear-gradient(0deg, rgba(13,8,12,0.68), rgba(13,8,12,0) 28%)" }} />
      <div style={{ position: "absolute", left: 58, top: weekly ? 155 : 202, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <img alt="Delveworn" src={`data:image/png;base64,${logo.toString("base64")}`} width={logoSize.width} height={logoSize.height} />
        <div style={{ display: "flex", alignItems: "center", marginTop: 29, marginLeft: 9, color: "#edc786" }}>
          <div style={{ display: "flex", width: 44, height: 2, background: "#af8054", marginRight: 17 }} />
          <span style={{ fontSize: 27, letterSpacing: "0.13em" }}>{weekly ? "WEEKLY CHALLENGE" : "BROWSER DUNGEON CRAWLER"}</span>
        </div>
        {weekly && <div style={{ marginLeft: 7, marginTop: 10, fontSize: 59, letterSpacing: "-0.035em" }}>The First Descent</div>}
      </div>
    </div>,
    { width, height },
  );
  await sharp(Buffer.from(await response.arrayBuffer())).jpeg({ quality: 89, mozjpeg: true }).toFile(destination);
}

async function main() {
  await renderCard("public/monsters/boss-1-dungeon-lord.webp", "app/challenge/first-descent-share.jpg", true);
  await renderCard("public/assets/delveworn-tier2-party-hero.webp", "app/opengraph-image.jpg", false);
}

void main();
