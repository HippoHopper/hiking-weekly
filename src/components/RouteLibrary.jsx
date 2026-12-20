import { ExternalLink, Footprints, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import library from "../data/route-library.json";

const withBase = (src) =>
  /^https?:\/\//.test(src) ? src : `${import.meta.env.BASE_URL}${src.replace(/^\//, "")}`;

const DISTANCE_FILTERS = [
  { id: "all", label: "全部里程" },
  { id: "short", label: "15km 内" },
  { id: "medium", label: "15–30km" },
  { id: "long", label: "30km 以上" },
];

const INTENSITY_FILTERS = [
  { id: "all", label: "全部强度" },
  { id: "relaxed", label: "轻松" },
  { id: "balanced", label: "适中" },
  { id: "challenge", label: "进阶" },
];

function isInDistanceRange(totalKm, range) {
  if (range === "short") return totalKm <= 15;
  if (range === "medium") return totalKm > 15 && totalKm <= 30;
  if (range === "long") return totalKm > 30;
  return true;
}

function FilterButton({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
        active
          ? "border-moss-700 bg-moss-700 text-sand-50"
          : "border-moss-200 bg-white text-moss-700 hover:border-moss-500"
      }`}
    >
      {children}
    </button>
  );
}

function RouteCard({ route }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-moss-200/70 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-moss-500/60">
      <div className="relative h-32 bg-moss-100">
        {route.cover_photo ? (
          <img
            src={withBase(route.cover_photo)}
            alt={`${route.destination_label} 徒步实景`}
            className="h-full w-full object-cover"
            loading="lazy"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-moss-900/65 via-moss-900/10 to-transparent" />
        <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-3 text-sand-50">
          <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate">{route.city}</span>
          </p>
          <span className="shrink-0 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-moss-800">
            {route.intensity.label}
          </span>
        </div>
      </div>

      <div className="p-4">
        <p className="text-[11px] font-medium tracking-wide text-sea-600">{route.destination_label} · 真实轨迹</p>
        <h3 className="mt-1.5 line-clamp-2 min-h-[3rem] font-display text-lg font-semibold leading-snug text-moss-900">
          {route.title}
        </h3>

        <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-moss-800">
          <Footprints className="h-4 w-4 text-moss-500" aria-hidden />
          {route.total_km} km
          <span className="text-xs font-normal text-moss-500">两日合计</span>
        </div>

        <div className="mt-3 space-y-2 border-t border-moss-100 pt-3">
          {route.days.map((day) => (
            <a
              key={day.day}
              href={day.source_url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-2 text-xs text-moss-600 hover:text-moss-900"
            >
              <span className="inline-flex h-5 w-9 shrink-0 items-center justify-center rounded-full bg-moss-100 text-[10px] font-semibold text-moss-700">
                Day {day.day}
              </span>
              <span className="min-w-0 flex-1 truncate">{day.name}</span>
              <span className="shrink-0 text-moss-500">{day.distance_km}km</span>
              <ExternalLink className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-100" aria-hidden />
            </a>
          ))}
        </div>

        {route.themes.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {route.themes.slice(0, 3).map((theme) => (
              <span key={theme} className="rounded-full bg-sand-50 px-2 py-0.5 text-[10px] text-moss-600">
                {theme}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default function RouteLibrary() {
  const [city, setCity] = useState("all");
  const [intensity, setIntensity] = useState("all");
  const [distance, setDistance] = useState("all");
  const [query, setQuery] = useState("");

  const cities = useMemo(() => [...new Set(library.routes.map((route) => route.city))].sort((a, b) => a.localeCompare(b, "zh-CN")), []);
  const visible = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return library.routes.filter((route) => {
      const haystack = [route.city, route.destination_label, route.title, ...route.themes, ...route.days.map((day) => day.name)]
        .join(" ")
        .toLowerCase();
      return (
        (city === "all" || route.city === city) &&
        (intensity === "all" || route.intensity.key === intensity) &&
        isInDistanceRange(route.total_km, distance) &&
        (!keyword || haystack.includes(keyword))
      );
    });
  }, [city, intensity, distance, query]);

  return (
    <main className="mt-6 flex-1">
      <section className="border-b border-moss-200/70 pb-6">
        <p className="text-xs tracking-[0.18em] text-sea-600">TRAIL LIBRARY</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold text-moss-900">路线库</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-moss-700">
              已收录 {library.total_tracks} 条真实轨迹，整理为 {library.ready_route_count} 条完整双日路线。按目的地、强度和里程挑选，再打开两步路查看原始轨迹。
            </p>
          </div>
          <p className="rounded-full bg-moss-100 px-3 py-1.5 text-xs text-moss-700">
            {library.pending_track_count ? `${library.pending_track_count} 条单日轨迹仍在等待配对` : "所有轨迹已完成双日配对"}
          </p>
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-moss-200/70 bg-white/75 p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <label className="relative block min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-moss-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索城市、路线或途经地点"
              className="w-full rounded-xl border border-moss-200 bg-white py-2.5 pl-9 pr-3 text-sm text-moss-900 outline-none transition placeholder:text-moss-400 focus:border-moss-500 focus:ring-2 focus:ring-moss-100"
            />
          </label>
          <div className="flex items-center gap-2 text-xs text-moss-500">
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            筛选后 {visible.length} 条
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-moss-500">城市</span>
            <FilterButton active={city === "all"} onClick={() => setCity("all")}>全部</FilterButton>
            {cities.map((option) => (
              <FilterButton key={option} active={city === option} onClick={() => setCity(option)}>
                {option}
              </FilterButton>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs text-moss-500">强度</span>
            {INTENSITY_FILTERS.map((option) => (
              <FilterButton key={option.id} active={intensity === option.id} onClick={() => setIntensity(option.id)}>
                {option.label}
              </FilterButton>
            ))}
            <span className="ml-2 mr-1 text-xs text-moss-500">里程</span>
            {DISTANCE_FILTERS.map((option) => (
              <FilterButton key={option.id} active={distance === option.id} onClick={() => setDistance(option.id)}>
                {option.label}
              </FilterButton>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6">
        {visible.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((route) => (
              <RouteCard key={route.id} route={route} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-moss-200 bg-white/60 px-6 py-16 text-center text-sm text-moss-600">
            没有符合条件的路线，试试放宽筛选。
          </div>
        )}
      </section>
    </main>
  );
}
