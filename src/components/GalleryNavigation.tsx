import Link from "next/link";
import { galleryHref, galleryModes, type GalleryMode } from "@/lib/galeria";

export function GalleryNavigation({ current, className }: { current?: GalleryMode; className?: string }) {
  return (
    <nav aria-label="Explorar la galería por categoría" className={className}>
      <ul className="flex flex-wrap gap-2">
        {galleryModes.map(({ id, label }) => (
          <li key={id}>
            <Link href={galleryHref(id)} className="chip min-h-10" data-active={current === id} aria-current={current === id ? "page" : undefined}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
