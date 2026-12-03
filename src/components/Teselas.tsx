"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

interface Plan { width: number; height: number; tiles: { x: number; y: number; w: number; h: number; url: string }[] }
interface Bounds { left: number; top: number; width: number; height: number; viewportWidth: number; viewportHeight: number }

export function CapaTeselas({ src, image, frame, zoom = 1, transform = "" }: {
  src: string; image: RefObject<HTMLImageElement | null>; frame: RefObject<HTMLElement | null>; zoom?: number; transform?: string;
}) {
  const [visible, setVisible] = useState(false);
  const [plan, setPlan] = useState<(Plan & { level: number }) | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const level = zoom >= 3 ? 2 : zoom > 1.3 ? 1 : 0;
  const supportsTiles = /^\/(?:media\/[^/]+|medios\/fotos\/[a-f0-9]{64}\/vista)\.webp$/i.test(src);

  useEffect(() => {
    if (!supportsTiles || !frame.current) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setVisible(true); });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [frame, supportsTiles]);

  useEffect(() => {
    if (!supportsTiles || !visible) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ imagen: src, nivel: String(level), sello: "2" });
    void fetch(`/api/teselas?${params}`, { signal: controller.signal }).then((res) => res.ok ? res.json() : null)
      .then((value: Plan | null) => { if (value && !controller.signal.aborted) setPlan({ ...value, level }); }).catch(() => {});
    return () => controller.abort();
  }, [src, level, visible, supportsTiles]);

  useEffect(() => {
    const photo = image.current, region = frame.current;
    if (!plan || !photo || !region) return;
    function measure() {
      if (!photo || !region || !photo.naturalWidth) return;
      const box = photo.getBoundingClientRect(), stage = region.getBoundingClientRect();
      const ratio = Math.min(box.width / plan!.width, box.height / plan!.height);
      setBounds({ left: box.left - stage.left + (box.width - plan!.width * ratio) / 2,
        top: box.top - stage.top + (box.height - plan!.height * ratio) / 2,
        width: plan!.width * ratio, height: plan!.height * ratio, viewportWidth: stage.width, viewportHeight: stage.height });
    }
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(photo);
    resize.observe(region);
    photo.addEventListener("load", measure);
    return () => { resize.disconnect(); photo.removeEventListener("load", measure); };
  }, [image, frame, plan, transform]);

  if (!plan || !bounds) return null;
  const { left, top, width, height, viewportWidth, viewportHeight } = bounds;
  const show = plan.tiles.filter((tile) => left + (tile.x + tile.w) * width / plan.width > 0 && top + (tile.y + tile.h) * height / plan.height > 0 &&
    left + tile.x * width / plan.width < viewportWidth && top + tile.y * height / plan.height < viewportHeight);
  return <span className="capa-teselas pointer-events-none absolute overflow-hidden" style={{ left, top, width, height }} aria-hidden data-nivel={plan.level}>
    {show.map((tile) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="tesela" alt="" key={tile.url} src={tile.url} draggable={false} decoding="async" style={{
        left: `${100 * tile.x / plan.width}%`, top: `${100 * tile.y / plan.height}%`,
        width: `${100 * tile.w / plan.width}%`, height: `${100 * tile.h / plan.height}%`,
      }} onError={(event) => {
        const img = event.currentTarget;
        if (!img.dataset.reintento) { img.dataset.reintento = "1"; setTimeout(() => { if (img.isConnected) img.src = `${tile.url}?intento=1`; }, 800); }
      }} />
    ))}
  </span>;
}

export function ImagenTeselada({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const frame = useRef<HTMLSpanElement>(null);
  const image = useRef<HTMLImageElement>(null);
  return <span ref={frame} className="relative inline-block max-w-full align-middle">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={image} src={src} alt={alt} fetchPriority="high" className={className} />
    <CapaTeselas src={src} image={image} frame={frame} />
  </span>;
}
