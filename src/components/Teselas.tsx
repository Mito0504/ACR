"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

interface Plan { width: number; height: number; tiles: { x: number; y: number; w: number; h: number; url: string }[] }
interface Bounds { left: number; top: number; width: number; height: number; clip?: { left: number; top: number; right: number; bottom: number } }

export function CapaTeselas({ src, image, surface, viewport, zoom = 1, transform }: {
  src: string; image: RefObject<HTMLImageElement | null>; surface: RefObject<HTMLElement | null>;
  viewport?: RefObject<HTMLElement | null>; zoom?: number; transform?: string;
}) {
  const [visible, setVisible] = useState(Boolean(viewport));
  const [loaded, setLoaded] = useState<(Plan & { level: number; src: string }) | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const level = zoom >= 3 ? 2 : zoom > 1.3 ? 1 : 0;
  const supportsTiles = /^\/(?:media\/[^/]+|medios\/fotos\/[a-f0-9]{64}\/vista)\.webp$/i.test(src);
  const plan = loaded?.src === src ? loaded : null;

  useEffect(() => {
    if (!supportsTiles || visible || !surface.current) return;
    if (typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setVisible(true); });
    observer.observe(surface.current);
    return () => observer.disconnect();
  }, [surface, supportsTiles, visible]);

  useEffect(() => {
    if (!supportsTiles || !visible) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ imagen: src, nivel: String(level), sello: "2" });
    let retry: ReturnType<typeof setTimeout> | undefined;
    async function load(attempt: number) {
      try {
        const response = await fetch(`/api/teselas?${params}`, { signal: controller.signal });
        if (response.status === 404) return;
        if (!response.ok) throw new Error(`Teselas: ${response.status}`);
        const value: Plan = await response.json();
        if (!controller.signal.aborted) setLoaded({ ...value, level, src });
      } catch {
        if (!controller.signal.aborted && attempt < 2) retry = setTimeout(() => void load(attempt + 1), 500 * (attempt + 1));
      }
    }
    void load(0);
    return () => { controller.abort(); clearTimeout(retry); };
  }, [src, level, visible, supportsTiles]);

  useLayoutEffect(() => {
    const photo = image.current, region = surface.current, stage = viewport?.current;
    if (!plan || !photo || !region) return;
    const measure = () => {
      const style = getComputedStyle(photo);
      const boxWidth = parseFloat(style.width), boxHeight = parseFloat(style.height);
      const box = photo.getBoundingClientRect(), plane = region.getBoundingClientRect();
      if (!photo.naturalWidth || !boxWidth || !boxHeight || !box.width || !box.height) return;
      // La foto y sus teselas comparten la superficie que se desplaza y se escala.
      const ratio = Math.min(boxWidth / photo.naturalWidth, boxHeight / photo.naturalHeight);
      const width = photo.naturalWidth * ratio, height = photo.naturalHeight * ratio;
      const insetX = (boxWidth - width) / 2, insetY = (boxHeight - height) / 2;
      const scaleX = box.width / boxWidth, scaleY = box.height / boxHeight;
      let clip: Bounds["clip"];
      if (stage) {
        const area = stage.getBoundingClientRect();
        clip = { left: (area.left - box.left) / scaleX - insetX, top: (area.top - box.top) / scaleY - insetY,
          right: (area.right - box.left) / scaleX - insetX, bottom: (area.bottom - box.top) / scaleY - insetY };
      }
      setBounds({ left: (box.left - plane.left) / scaleX + insetX, top: (box.top - plane.top) / scaleY + insetY, width, height, clip });
    };
    measure();
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : undefined;
    resize?.observe(photo);
    resize?.observe(region);
    if (stage) resize?.observe(stage);
    if (!resize) window.addEventListener("resize", measure);
    photo.addEventListener("load", measure);
    return () => { resize?.disconnect(); window.removeEventListener("resize", measure); photo.removeEventListener("load", measure); };
  }, [image, surface, viewport, plan, transform]);

  if (!plan || !bounds) return null;
  const { left, top, width, height, clip } = bounds;
  const show = clip ? plan.tiles.filter((tile) => (tile.x + tile.w) * width / plan.width > clip.left && (tile.y + tile.h) * height / plan.height > clip.top &&
    tile.x * width / plan.width < clip.right && tile.y * height / plan.height < clip.bottom) : plan.tiles;
  return <span className="capa-teselas pointer-events-none absolute overflow-hidden" style={{ left, top, width, height }} aria-hidden data-nivel={plan.level}>
    {show.map((tile) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="tesela" alt="" key={tile.url} src={tile.url} draggable={false} decoding="async" style={{
        left: `${100 * tile.x / plan.width}%`, top: `${100 * tile.y / plan.height}%`,
        width: `${100 * tile.w / plan.width}%`, height: `${100 * tile.h / plan.height}%`,
      }} onError={(event) => {
        const img = event.currentTarget;
        if (!img.dataset.reintento) {
          img.dataset.reintento = "1";
          setTimeout(() => { if (img.isConnected) img.src = `${tile.url}?intento=1`; }, 800);
        }
      }} />
    ))}
  </span>;
}

export function ImagenTeselada({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const frame = useRef<HTMLSpanElement>(null);
  const image = useRef<HTMLImageElement>(null);
  return <span ref={frame} className="imagen-teselada relative inline-block max-w-full align-middle">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={image} src={src} alt={alt} fetchPriority="high" className={className} />
    <CapaTeselas src={src} image={image} surface={frame} />
  </span>;
}
