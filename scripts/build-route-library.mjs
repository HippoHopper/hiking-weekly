#!/usr/bin/env node
/**
 * 将真实轨迹库存压缩为前端可直接读取的路线库索引。
 * 只保留列表页需要的字段，不向浏览器下发完整 GPS 折线。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildGroups, normalizeLibrary, trackKm } from "./lib/rotation.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const libraryPath = path.join(HERE, "track-library.json");
const destinationsPath = path.join(HERE, "lib", "destinations.json");
const outputPath = path.join(ROOT, "src", "data", "route-library.json");

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const round1 = (value) => Math.round(value * 10) / 10;

function usableName(track, day) {
  const name = String(track.name || "").trim();
  return name && !/^\(未命名轨迹\)$/.test(name) ? name : `Day ${day} 已收录轨迹`;
}

function intensity(totalKm) {
  if (totalKm <= 15) return { key: "relaxed", label: "轻松" };
  if (totalKm <= 30) return { key: "balanced", label: "适中" };
  return { key: "challenge", label: "进阶" };
}

const library = normalizeLibrary(readJson(libraryPath));
const destinationsRaw = readJson(destinationsPath);
const destinations = Array.isArray(destinationsRaw) ? destinationsRaw : destinationsRaw.destinations || [];
const { groups, orphans } = buildGroups(library.tracks, destinations);

const routes = groups
  .map((group) => {
    const [day1, day2] = group.tracks;
    const day1Km = trackKm(day1) || 0;
    const day2Km = trackKm(day2) || 0;
    const totalKm = round1(day1Km + day2Km);
    const meta = group.destination || {};
    const firstNamed = [day1, day2]
      .map((track, index) => usableName(track, index + 1))
      .find((name) => !name.includes("已收录轨迹"));

    return {
      id: group.id,
      city: group.city || meta.city || "未归类",
      destination_label: meta.label || meta.city || group.city || "周末徒步",
      title: firstNamed || `${meta.label || meta.city || group.city || "周末"}双日徒步`,
      themes: Array.isArray(meta.themes) ? meta.themes : [],
      total_km: totalKm,
      intensity: intensity(totalKm),
      cover_photo: [day1, day2].flatMap((track) => track.photos || [])[0] || null,
      days: [day1, day2].map((track, index) => ({
        day: index + 1,
        name: usableName(track, index + 1),
        distance_km: trackKm(track),
        source_url: track.url,
      })),
    };
  })
  .sort((a, b) => a.city.localeCompare(b.city, "zh-CN") || a.title.localeCompare(b.title, "zh-CN"));

const result = {
  version: 1,
  generated_at: new Date().toISOString(),
  total_tracks: library.tracks.length,
  ready_route_count: routes.length,
  pending_track_count: orphans.length,
  routes,
};

fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`);
console.log(
  `[route-library] ${result.total_tracks} 条轨迹 → ${result.ready_route_count} 条完整双日路线，${result.pending_track_count} 条待配对`,
);
