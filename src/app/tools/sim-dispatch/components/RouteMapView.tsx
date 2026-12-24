"use client";

import { useMemo, useRef, useState } from 'react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import worldAtlas50m from 'world-atlas/countries-50m.json';
import { Eye, EyeOff, Globe, LocateFixed, Minus, Plus, X } from 'lucide-react';
import { useLanguage } from '@/components/LanguageProvider';
import type { Locale } from '@/lib/i18n';
import { AIRPORTS_CATALOG } from '../data/airports';
import { formatDuration, generateGreatCircleArc } from '../utils/flightMath';
import type { AirportWeather, FlightBriefing, WaypointItem } from '../types/aviation';

interface RouteMapViewProps {
  briefing: FlightBriefing;
}

interface ViewState {
  scale: number;
  tx: number;
  ty: number;
}

const SVG_W = 1000;
const SVG_H = 540;

const worldTopology = worldAtlas50m as unknown as Topology<{ countries: GeometryCollection }>;
const countriesGeo = feature(worldTopology, worldTopology.objects.countries);
const graticuleGeo = geoGraticule10();

const baseProjection = geoNaturalEarth1().fitSize([SVG_W - 24, SVG_H - 24], {
  type: 'Sphere',
});
baseProjection.translate([SVG_W / 2, SVG_H / 2]);
const basePathGen = geoPath(baseProjection);

const COUNTRIES_PATHS = countriesGeo.features.map((f, idx) => ({
  id: `${String((f as { id?: string | number }).id ?? 'c')}-${idx}`,
  d: basePathGen(f) || '',
}));
const GRATICULE_PATH = basePathGen(graticuleGeo) || '';
const SPHERE_PATH = basePathGen({ type: 'Sphere' }) || '';

const MAP_COPY: Record<
  Locale,
  {
    alternateBtn: (icao: string) => string;
    greatCircleBtn: string;
    windArrowsBtn: string;
    worldBtn: string;
    fitRouteBtn: string;
    mapAriaLabel: (dep: string, arr: string) => string;
    zoomInTitle: string;
    zoomOutTitle: string;
    closeLabel: string;
    posLabel: string;
    altLabel: string;
    legLabel: string;
    totalLabel: string;
    windLabel: string;
    distFromArrLabel: string;
    elevLabel: string;
    panZoomHint: string;
    waypointsTitle: string;
    waypointsSubtitle: string;
    legendDep: string;
    legendArr: string;
    legendTocTod: string;
    legendAltn: string;
    legendWind: string;
    windTooltip: (icao: string, dir: number, spd: number) => string;
  }
> = {
  en: {
    alternateBtn: (icao) => `Alternate (${icao})`,
    greatCircleBtn: 'Great Circle',
    windArrowsBtn: 'Wind Arrows',
    worldBtn: 'World',
    fitRouteBtn: 'Fit Route',
    mapAriaLabel: (dep, arr) => `Flight route world map from ${dep} to ${arr}`,
    zoomInTitle: 'Zoom in',
    zoomOutTitle: 'Zoom out',
    closeLabel: 'Close',
    posLabel: 'Pos',
    altLabel: 'Alt',
    legLabel: 'Leg',
    totalLabel: 'Total',
    windLabel: 'Wind',
    distFromArrLabel: 'Distance (from ARR)',
    elevLabel: 'Elev',
    panZoomHint: 'Drag: pan · Scroll: zoom',
    waypointsTitle: 'Route Waypoints',
    waypointsSubtitle: 'Click a waypoint to focus on map',
    legendDep: 'DEP',
    legendArr: 'ARR',
    legendTocTod: 'TOC/TOD',
    legendAltn: 'ALTN',
    legendWind: 'Wind',
    windTooltip: (icao, dir, spd) => `${icao} Wind ${String(dir).padStart(3, '0')}° / ${spd} kt`,
  },
  tr: {
    alternateBtn: (icao) => `Yedek (${icao})`,
    greatCircleBtn: 'Büyük Çember',
    windArrowsBtn: 'Rüzgâr Oku',
    worldBtn: 'Dünya',
    fitRouteBtn: 'Rotaya Odaklan',
    mapAriaLabel: (dep, arr) => `${dep} ile ${arr} arası dünya haritası uçuş rotası`,
    zoomInTitle: 'Yakınlaştır',
    zoomOutTitle: 'Uzaklaştır',
    closeLabel: 'Kapat',
    posLabel: 'Konum',
    altLabel: 'İrtifa',
    legLabel: 'Bacak',
    totalLabel: 'Toplam',
    windLabel: 'Rüzgâr',
    distFromArrLabel: 'Mesafe (Varıştan)',
    elevLabel: 'Rakım',
    panZoomHint: 'Sürükle: kaydır · Tekerlek: yakınlaştır',
    waypointsTitle: 'Rota Noktaları',
    waypointsSubtitle: 'Haritada odaklanmak için noktaya tıklayın',
    legendDep: 'DEP',
    legendArr: 'ARR',
    legendTocTod: 'TOC/TOD',
    legendAltn: 'ALTN',
    legendWind: 'Rüzgâr',
    windTooltip: (icao, dir, spd) => `${icao} Rüzgâr ${String(dir).padStart(3, '0')}° / ${spd} kt`,
  },
  de: {
    alternateBtn: (icao) => `Ausweich (${icao})`,
    greatCircleBtn: 'Großkreis',
    windArrowsBtn: 'Windpfeile',
    worldBtn: 'Welt',
    fitRouteBtn: 'Route zentrieren',
    mapAriaLabel: (dep, arr) => `Weltkarte der Flugroute von ${dep} nach ${arr}`,
    zoomInTitle: 'Vergrößern',
    zoomOutTitle: 'Verkleinern',
    closeLabel: 'Schließen',
    posLabel: 'Pos.',
    altLabel: 'Höhe',
    legLabel: 'Abschnitt',
    totalLabel: 'Gesamt',
    windLabel: 'Wind',
    distFromArrLabel: 'Distanz (ab Ziel)',
    elevLabel: 'Platzhöhe',
    panZoomHint: 'Ziehen: verschieben · Scrollen: zoomen',
    waypointsTitle: 'Wegpunkte',
    waypointsSubtitle: 'Wegpunkt anklicken, um auf der Karte zu fokussieren',
    legendDep: 'DEP',
    legendArr: 'ARR',
    legendTocTod: 'TOC/TOD',
    legendAltn: 'ALTN',
    legendWind: 'Wind',
    windTooltip: (icao, dir, spd) => `${icao} Wind ${String(dir).padStart(3, '0')}° / ${spd} kt`,
  },
};

function projectPoint(lon: number, lat: number): [number, number] | null {
  const pt = baseProjection([lon, lat]);
  return pt ? [pt[0], pt[1]] : null;
}

function buildPolylinePath(coords: Array<[number, number]>): string {
  // coords are [lat, lon]; split segment if crossing antimeridian
  let d = '';
  let prevPt: [number, number] | null = null;
  for (const [lat, lon] of coords) {
    const pt = projectPoint(lon, lat);
    if (!pt) continue;
    if (!prevPt || Math.abs(pt[0] - prevPt[0]) > SVG_W * 0.45) {
      d += `M${pt[0].toFixed(2)},${pt[1].toFixed(2)} `;
    } else {
      d += `L${pt[0].toFixed(2)},${pt[1].toFixed(2)} `;
    }
    prevPt = pt;
  }
  return d.trim();
}

function computeFitView(points: Array<{ lat: number; lon: number }>): ViewState {
  const projected = points
    .map((p) => projectPoint(p.lon, p.lat))
    .filter((p): p is [number, number] => Boolean(p));

  if (projected.length === 0) {
    return { scale: 1, tx: 0, ty: 0 };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of projected) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const dx = Math.max(12, maxX - minX);
  const dy = Math.max(12, maxY - minY);
  const padX = SVG_W * 0.22;
  const padY = SVG_H * 0.22;
  const targetScale = Math.min((SVG_W - padX * 2) / dx, (SVG_H - padY * 2) / dy);
  const scale = Math.max(1, Math.min(18, targetScale));

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return {
    scale,
    tx: SVG_W / 2 - cx * scale,
    ty: SVG_H / 2 - cy * scale,
  };
}

function clampView(next: ViewState): ViewState {
  const scale = Math.max(1, Math.min(24, next.scale));
  const minTx = SVG_W - SVG_W * scale;
  const minTy = SVG_H - SVG_H * scale;
  const margin = 80;
  return {
    scale,
    tx: Math.max(minTx - margin, Math.min(margin, next.tx)),
    ty: Math.max(minTy - margin, Math.min(margin, next.ty)),
  };
}

function windArrowAngle(wx: AirportWeather): number | null {
  if (!wx.available || typeof wx.windDirDeg !== 'number' || !wx.windSpeedKts) {
    return null;
  }
  return (wx.windDirDeg + 180) % 360;
}

export function RouteMapView({ briefing }: RouteMapViewProps) {
  const { locale } = useLanguage();
  const copy = MAP_COPY[locale] ?? MAP_COPY.en;

  const {
    depAirport,
    arrAirport,
    altnAirport,
    depWeather,
    arrWeather,
    dispatch,
    fuelWeight,
    waypointsComputed,
  } = briefing;

  const initialFitPoints = useMemo(() => {
    const pts = waypointsComputed.map((wp) => ({ lat: wp.lat, lon: wp.lon }));
    if (altnAirport) pts.push({ lat: altnAirport.lat, lon: altnAirport.lon });
    return pts;
  }, [waypointsComputed, altnAirport]);

  const [view, setView] = useState<ViewState>(() => computeFitView(initialFitPoints));
  const [showAlternate, setShowAlternate] = useState(true);
  const [showGreatCircle, setShowGreatCircle] = useState(true);
  const [showWindArrows, setShowWindArrows] = useState(true);
  const [selectedWp, setSelectedWp] = useState<
    WaypointItem | { type: 'ALTN'; ident: string; name: string; lat: number; lon: number } | null
  >(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number; tx: number; ty: number }>({
    active: false,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
  });

  // Route polyline paths (antimeridian-safe)
  const routeSegmentsPath = useMemo(() => {
    const allCoords: Array<[number, number]> = [];
    for (let i = 0; i < waypointsComputed.length - 1; i++) {
      const a = waypointsComputed[i];
      const b = waypointsComputed[i + 1];
      const seg = generateGreatCircleArc(a.lat, a.lon, b.lat, b.lon, 14);
      if (i > 0) seg.shift();
      allCoords.push(...seg);
    }
    return buildPolylinePath(allCoords);
  }, [waypointsComputed]);

  const greatCirclePath = useMemo(() => {
    const arc = generateGreatCircleArc(
      depAirport.lat,
      depAirport.lon,
      arrAirport.lat,
      arrAirport.lon,
      48
    );
    return buildPolylinePath(arc);
  }, [depAirport, arrAirport]);

  const alternatePath = useMemo(() => {
    if (!altnAirport) return '';
    const arc = generateGreatCircleArc(
      arrAirport.lat,
      arrAirport.lon,
      altnAirport.lat,
      altnAirport.lon,
      20
    );
    return buildPolylinePath(arc);
  }, [arrAirport, altnAirport]);

  const handleZoomAt = (factor: number, clientX?: number, clientY?: number) => {
    const svg = svgRef.current;
    let cx = SVG_W / 2;
    let cy = SVG_H / 2;
    if (svg && clientX !== undefined && clientY !== undefined) {
      const rect = svg.getBoundingClientRect();
      cx = ((clientX - rect.left) / rect.width) * SVG_W;
      cy = ((clientY - rect.top) / rect.height) * SVG_H;
    }
    setView((prev) => {
      const nextScale = Math.max(1, Math.min(24, prev.scale * factor));
      const worldX = (cx - prev.tx) / prev.scale;
      const worldY = (cy - prev.ty) / prev.scale;
      return clampView({
        scale: nextScale,
        tx: cx - worldX * nextScale,
        ty: cy - worldY * nextScale,
      });
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-map-interactive="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      tx: view.tx,
      ty: view.ty,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragRef.current.x) / rect.width) * SVG_W;
    const dy = ((e.clientY - dragRef.current.y) / rect.height) * SVG_H;
    setView((prev) =>
      clampView({
        ...prev,
        tx: dragRef.current.tx + dx,
        ty: dragRef.current.ty + dy,
      })
    );
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
    handleZoomAt(factor, e.clientX, e.clientY);
  };

  const handleFitRoute = () => {
    const pts = waypointsComputed.map((wp) => ({ lat: wp.lat, lon: wp.lon }));
    if (showAlternate && altnAirport) pts.push({ lat: altnAirport.lat, lon: altnAirport.lon });
    setView(computeFitView(pts));
  };

  const handleWorldView = () => {
    setView({ scale: 1, tx: 0, ty: 0 });
  };

  const handleFocusWaypoint = (wp: WaypointItem) => {
    setSelectedWp(wp);
    const pt = projectPoint(wp.lon, wp.lat);
    if (!pt) return;
    setView((prev) => {
      const targetScale = Math.max(prev.scale, 6.5);
      return clampView({
        scale: targetScale,
        tx: SVG_W / 2 - pt[0] * targetScale,
        ty: SVG_H / 2 - pt[1] * targetScale,
      });
    });
  };

  const invScale = 1 / view.scale;
  const depWindRot = windArrowAngle(depWeather);
  const arrWindRot = windArrowAngle(arrWeather);
  const depPt = projectPoint(depAirport.lon, depAirport.lat);
  const arrPt = projectPoint(arrAirport.lon, arrAirport.lat);
  const altnPt = altnAirport ? projectPoint(altnAirport.lon, altnAirport.lat) : null;
  const hasAnyWindArrow = depWindRot !== null || arrWindRot !== null;

  const activeRouteIds = new Set([
    depAirport.icao,
    arrAirport.icao,
    altnAirport?.icao || '',
  ]);

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      {/* Toolbar */}
      <div className="bg-white border border-[#DCE3EC] rounded-xl px-3.5 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm min-w-0">
          <span className="font-mono font-semibold text-[#0F1B2D]">
            {depAirport.icao} → {arrAirport.icao}
          </span>
          <span className="text-[#DCE3EC]" aria-hidden="true">·</span>
          <span className="font-mono text-xs text-[#526071] tabular-nums break-words">
            {fuelWeight.routeDistanceNm} NM · FL{dispatch.cruiseFlightLevel} · {dispatch.sid} / {dispatch.star}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {altnAirport && (
            <button
              type="button"
              onClick={() => setShowAlternate((v) => !v)}
              className={`h-8 px-2.5 sm:px-3 rounded-lg border text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                showAlternate
                  ? 'border-[#FDE68A] bg-[#FFF7ED] text-[#B45309]'
                  : 'border-[#DCE3EC] bg-white text-[#526071]'
              }`}
            >
              {showAlternate ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
              <span>{copy.alternateBtn(altnAirport.icao)}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGreatCircle((v) => !v)}
            className={`h-8 px-2.5 sm:px-3 rounded-lg border text-xs font-medium transition-colors inline-flex items-center whitespace-nowrap cursor-pointer ${
              showGreatCircle
                ? 'border-[#CBD5E1] bg-[#F4F6F9] text-[#0F1B2D]'
                : 'border-[#DCE3EC] bg-white text-[#526071]'
            }`}
          >
            {copy.greatCircleBtn}
          </button>
          <button
            type="button"
            onClick={() => setShowWindArrows((v) => !v)}
            className={`h-8 px-2.5 sm:px-3 rounded-lg border text-xs font-medium transition-colors inline-flex items-center whitespace-nowrap cursor-pointer ${
              showWindArrows
                ? 'border-[#CBD5E1] bg-[#F4F6F9] text-[#0F1B2D]'
                : 'border-[#DCE3EC] bg-white text-[#526071]'
            }`}
          >
            {copy.windArrowsBtn}
          </button>
          <button
            type="button"
            onClick={handleWorldView}
            className="h-8 px-2.5 sm:px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.worldBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleFitRoute}
            className="h-8 px-2.5 sm:px-3 rounded-lg border border-[#DCE3EC] bg-white hover:bg-[#F4F6F9] text-xs font-medium text-[#0F1B2D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 shrink-0" />
            <span>{copy.fitRouteBtn}</span>
          </button>
        </div>
      </div>

      {/* Offline Vector World Map + Waypoint Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px] gap-4 items-stretch min-w-0">
        <div className="min-w-0 w-full bg-[#DCE8F3] dark:bg-[#0b121c] border border-[#DCE3EC] rounded-xl overflow-hidden relative min-h-[300px] sm:min-h-[440px] lg:min-h-[540px] select-none">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full h-full min-h-[300px] sm:min-h-[440px] lg:min-h-[540px] block cursor-grab active:cursor-grabbing touch-none"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            role="img"
            aria-label={copy.mapAriaLabel(depAirport.icao, arrAirport.icao)}
          >
            <g transform={`translate(${view.tx}, ${view.ty}) scale(${view.scale})`}>
              {/* Globe ocean backdrop */}
              <path
                d={SPHERE_PATH}
                className="sim-map-ocean"
                fill="#E6EFF8"
                stroke="#BACAD9"
                strokeWidth={invScale}
              />

              {/* Latitude / longitude grid */}
              <path
                d={GRATICULE_PATH}
                className="sim-map-graticule"
                fill="none"
                stroke="#CFDCE8"
                strokeWidth={0.6 * invScale}
                opacity={0.75}
              />

              {/* Countries & borders */}
              <g>
                {COUNTRIES_PATHS.map((country) => (
                  <path
                    key={country.id}
                    d={country.d}
                    className="sim-map-land"
                    fill="#FFFFFF"
                    stroke="#C6D2DF"
                    strokeWidth={0.7 * invScale}
                  />
                ))}
              </g>

              {/* Subtle reference airports when zoomed in */}
              {view.scale >= 2.2 && (
                <g opacity={0.55}>
                  {AIRPORTS_CATALOG.filter((ap) => !activeRouteIds.has(ap.icao)).map((ap) => {
                    const pt = projectPoint(ap.lon, ap.lat);
                    if (!pt) return null;
                    return (
                      <g key={ap.icao}>
                        <circle cx={pt[0]} cy={pt[1]} r={1.8 * invScale} fill="#64748B" />
                        {view.scale >= 4.2 && (
                          <text
                            x={pt[0] + 4 * invScale}
                            y={pt[1] + 2.5 * invScale}
                            fontSize={8 * invScale}
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#64748B"
                          >
                            {ap.icao}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Great-circle dashed reference */}
              {showGreatCircle && greatCirclePath && (
                <path
                  d={greatCirclePath}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth={1.4 * invScale}
                  strokeDasharray={`${4 * invScale} ${5 * invScale}`}
                  opacity={0.6}
                />
              )}

              {/* Alternate route dashed line */}
              {showAlternate && alternatePath && (
                <path
                  d={alternatePath}
                  fill="none"
                  stroke="#B45309"
                  strokeWidth={2 * invScale}
                  strokeDasharray={`${5 * invScale} ${4 * invScale}`}
                  opacity={0.9}
                />
              )}

              {/* Active waypoint route polyline */}
              {routeSegmentsPath && (
                <path
                  d={routeSegmentsPath}
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth={2.8 * invScale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Live Wind Arrows at DEP / ARR */}
              {showWindArrows && depPt && depWindRot !== null && typeof depWeather.windDirDeg === 'number' && depWeather.windSpeedKts && (
                <g
                  transform={`translate(${depPt[0]}, ${depPt[1]}) scale(${invScale}) rotate(${depWindRot})`}
                  className="text-[#0F1B2D] dark:text-[#E2E8F0]"
                >
                  <title>{copy.windTooltip(depAirport.icao, depWeather.windDirDeg, depWeather.windSpeedKts)}</title>
                  <line x1="0" y1="22" x2="0" y2="-22" stroke="currentColor" strokeWidth="1.5" opacity="0.75" />
                  <polyline points="-5,-16 0,-23 5,-16" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.75" />
                </g>
              )}
              {showWindArrows && arrPt && arrWindRot !== null && typeof arrWeather.windDirDeg === 'number' && arrWeather.windSpeedKts && (
                <g
                  transform={`translate(${arrPt[0]}, ${arrPt[1]}) scale(${invScale}) rotate(${arrWindRot})`}
                  className="text-[#0F1B2D] dark:text-[#E2E8F0]"
                >
                  <title>{copy.windTooltip(arrAirport.icao, arrWeather.windDirDeg, arrWeather.windSpeedKts)}</title>
                  <line x1="0" y1="22" x2="0" y2="-22" stroke="currentColor" strokeWidth="1.5" opacity="0.75" />
                  <polyline points="-5,-16 0,-23 5,-16" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.75" />
                </g>
              )}

              {/* Alternate marker */}
              {showAlternate && altnAirport && altnPt && (
                <g
                  data-map-interactive="true"
                  className="cursor-pointer"
                  onClick={() =>
                    setSelectedWp({
                      type: 'ALTN',
                      ident: altnAirport.icao,
                      name: altnAirport.name,
                      lat: altnAirport.lat,
                      lon: altnAirport.lon,
                    })
                  }
                >
                  <circle
                    cx={altnPt[0]}
                    cy={altnPt[1]}
                    r={5 * invScale}
                    fill="#B45309"
                    stroke="#FFFFFF"
                    strokeWidth={1.6 * invScale}
                  />
                  <g transform={`translate(${altnPt[0]}, ${altnPt[1] + 13 * invScale}) scale(${invScale})`}>
                    <rect x="-32" y="-8" width="64" height="15" rx="3" fill="rgba(180,83,9,0.94)" />
                    <text
                      x="0"
                      y="2.5"
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight="600"
                      fill="#FFFFFF"
                    >
                      {altnAirport.icao}
                    </text>
                  </g>
                </g>
              )}

              {/* Waypoint markers */}
              {waypointsComputed.map((wp, idx) => {
                const pt = projectPoint(wp.lon, wp.lat);
                if (!pt) return null;
                const isDep = wp.type === 'DEP';
                const isArr = wp.type === 'ARR';
                const isKey = isDep || isArr || wp.type === 'TOC' || wp.type === 'TOD';
                const color = isDep
                  ? '#15803D'
                  : isArr
                    ? '#1D4ED8'
                    : wp.type === 'TOC' || wp.type === 'TOD'
                      ? '#0F1B2D'
                      : '#3B82F6';
                const radius = isDep || isArr ? 6.5 : wp.type === 'TOC' || wp.type === 'TOD' ? 4.5 : 3.5;
                const isSelected = selectedWp?.ident === wp.ident;

                return (
                  <g
                    key={`${wp.ident}-${idx}`}
                    data-map-interactive="true"
                    className="cursor-pointer"
                    onClick={() => setSelectedWp(wp)}
                  >
                    {isSelected && (
                      <circle
                        cx={pt[0]}
                        cy={pt[1]}
                        r={(radius + 4) * invScale}
                        fill="none"
                        stroke={color}
                        strokeWidth={1.8 * invScale}
                        opacity={0.45}
                      />
                    )}
                    <circle
                      cx={pt[0]}
                      cy={pt[1]}
                      r={radius * invScale}
                      fill={color}
                      stroke="#FFFFFF"
                      strokeWidth={1.6 * invScale}
                    />
                    {(isKey || view.scale >= 3.2) && (
                      <g
                        transform={`translate(${pt[0]}, ${
                          pt[1] + (isDep || isArr ? -14 : -10) * invScale
                        }) scale(${invScale})`}
                      >
                        <rect
                          x={-(wp.ident.length * 3.4 + 6)}
                          y="-9"
                          width={wp.ident.length * 6.8 + 12}
                          height="15"
                          rx="3"
                          fill={
                            isDep
                              ? 'rgba(21,128,61,0.95)'
                              : isArr
                                ? 'rgba(29,78,216,0.95)'
                                : isKey
                                  ? 'rgba(15,27,45,0.9)'
                                  : 'rgba(255,255,255,0.92)'
                          }
                          stroke={isKey ? 'none' : '#CBD5E1'}
                          strokeWidth="0.8"
                        />
                        <text
                          x="0"
                          y="1.5"
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight="600"
                          fill={isKey ? '#FFFFFF' : '#0F1B2D'}
                        >
                          {wp.ident}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Zoom Controls */}
          <div className="absolute top-3 left-3 flex flex-col bg-white border border-[#DCE3EC] rounded-lg shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => handleZoomAt(1.35)}
              title={copy.zoomInTitle}
              aria-label={copy.zoomInTitle}
              className="w-8 h-8 flex items-center justify-center text-[#0F1B2D] hover:bg-[#F4F6F9] border-b border-[#EDF1F6] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoomAt(1 / 1.35)}
              title={copy.zoomOutTitle}
              aria-label={copy.zoomOutTitle}
              className="w-8 h-8 flex items-center justify-center text-[#0F1B2D] hover:bg-[#F4F6F9] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>

          {/* Floating detail card when waypoint clicked */}
          {selectedWp && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-72 max-w-full bg-white/95 backdrop-blur border border-[#DCE3EC] rounded-lg p-3.5 shadow-lg">
              <div className="flex items-start justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#EDF1F6]">
                <div className="min-w-0">
                  <span className="font-mono text-sm font-semibold text-[#0F1B2D]">
                    {selectedWp.ident}
                  </span>
                  <span className="ml-2 text-xs text-[#526071]">{selectedWp.type}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWp(null)}
                  title={copy.closeLabel}
                  aria-label={copy.closeLabel}
                  className="text-[#8492A6] hover:text-[#0F1B2D] p-0.5 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-xs font-medium text-[#0F1B2D] mb-1.5 truncate">
                {selectedWp.name}
              </div>
              <div className="font-mono text-[11px] text-[#526071] tabular-nums space-y-0.5">
                <div>
                  {copy.posLabel}: {selectedWp.lat.toFixed(3)}°, {selectedWp.lon.toFixed(3)}°
                </div>
                {'airway' in selectedWp ? (
                  <>
                    <div>
                      {copy.altLabel}:{' '}
                      {selectedWp.altitudeFt >= 10000
                        ? `FL${Math.round(selectedWp.altitudeFt / 100)}`
                        : `${selectedWp.altitudeFt} ft`}{' '}
                      · {selectedWp.airway}
                    </div>
                    <div>
                      {copy.legLabel}: {selectedWp.legDistanceNm ?? 0} NM · {copy.totalLabel}:{' '}
                      {selectedWp.cumDistanceNm ?? 0} NM
                    </div>
                    <div>
                      ETE: {formatDuration(selectedWp.eteMinutes ?? 0)} · {copy.windLabel}:{' '}
                      {selectedWp.windLabel}
                    </div>
                  </>
                ) : (
                  <div>
                    {copy.distFromArrLabel}: {fuelWeight.alternateDistanceNm} NM · {copy.elevLabel}:{' '}
                    {altnAirport?.elevationFt ?? 0} ft
                  </div>
                )}
              </div>
            </div>
          )}

          <div
            className={`absolute bottom-2 right-3 text-[10px] text-[#526071] bg-white/85 px-2 py-0.5 rounded pointer-events-none ${
              selectedWp ? 'hidden sm:block' : 'block'
            }`}
          >
            {copy.panZoomHint}
          </div>
        </div>

        {/* Clickable Waypoint Sidebar */}
        <aside className="min-w-0 bg-white border border-[#DCE3EC] rounded-xl flex flex-col max-h-[420px] lg:max-h-[540px]">
          <div className="px-4 py-3.5 border-b border-[#EDF1F6]">
            <h2 className="text-sm font-semibold text-[#0F1B2D]">{copy.waypointsTitle}</h2>
            <p className="text-xs text-[#526071] mt-0.5">
              {copy.waypointsSubtitle}
            </p>
          </div>
          <ul className="divide-y divide-[#EDF1F6] overflow-y-auto flex-1">
            {waypointsComputed.map((wp, idx) => {
              const active = selectedWp?.ident === wp.ident;
              return (
                <li key={`${wp.ident}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => handleFocusWaypoint(wp)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      active ? 'bg-[#EFF4FF]' : 'hover:bg-[#F4F6F9]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#0F1B2D] truncate">
                        {wp.ident}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#526071] shrink-0">
                        {formatDuration(wp.eteMinutes ?? 0)} · {wp.cumDistanceNm} NM
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[11px] text-[#526071]">
                      <span className="truncate">{wp.type} · {wp.airway}</span>
                      <span className="font-mono shrink-0">
                        {wp.altitudeFt >= 10000
                          ? `FL${Math.round(wp.altitudeFt / 100)}`
                          : `${wp.altitudeFt} ft`}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="px-4 py-2.5 border-t border-[#EDF1F6] bg-[#F4F6F9] text-[11px] text-[#526071] flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#15803D]" /> {copy.legendDep}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" /> {copy.legendArr}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#0F1B2D]" /> {copy.legendTocTod}
            </span>
            {altnAirport && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-[#B45309]" /> {copy.legendAltn}
              </span>
            )}
            {showWindArrows && hasAnyWindArrow && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span aria-hidden="true" className="font-mono text-[11px] leading-none text-[#0F1B2D]">↗</span>{' '}
                {copy.legendWind}
              </span>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
