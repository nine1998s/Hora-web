"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, MapPin, X } from "lucide-react";
import type { Service } from "@/types";
import { formatPrice, getCategoryLabel } from "@/lib/config";

export function ServiceDetailDialog({
  service,
  onClose,
}: {
  service: Service | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (service && !dialog.open) {
      dialog.showModal();
    } else if (!service && dialog.open) {
      dialog.close();
    }
  }, [service]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="service-dialog-title"
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          dialogRef.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
      className="w-full overflow-hidden shadow-2xl"
    >
      {service && (
        <div className="flex max-h-[90dvh] flex-col overflow-y-auto bg-deep-blue text-cream">
          <div className="relative aspect-[16/9] w-full shrink-0 bg-navy-deep">
            <Image
              src={service.image_url || "/images/services/natal-chart.jpg"}
              alt={service.name_th}
              fill
              sizes="(max-width: 768px) 95vw, 768px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-deep-blue via-deep-blue/25 to-transparent" />
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="ปิดหน้าต่างรายละเอียดบริการ"
              autoFocus
              className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold/30 bg-navy/80 text-cream backdrop-blur-sm transition-colors hover:border-gold hover:text-gold"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-6 sm:p-8">
            <p className="text-xs font-medium tracking-[0.18em] text-gold uppercase">
              {getCategoryLabel(service.category, "th")} ·{" "}
              <span lang="en">{service.name_en}</span>
            </p>
            <h1 id="service-dialog-title" className="mt-2 text-2xl font-semibold text-cream sm:text-3xl">
              {service.name_th}
            </h1>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-navy/60 px-3 py-1.5">
                <Clock className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                {service.duration_minutes ? `ระยะเวลาประมาณ ${service.duration_minutes} นาที` : "ระยะเวลาตามขอบเขตงาน"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-navy/60 px-3 py-1.5 text-gold">
                {formatPrice(service.price_thb, service.price_note)}
              </span>
              {service.requires_birthplace && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/20 bg-navy/60 px-3 py-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  ต้องระบุจังหวัด/สถานที่เกิด
                </span>
              )}
            </div>

            <p className="mt-6 text-sm leading-relaxed text-cream/90 sm:text-base">
              {service.description}
            </p>

            {service.highlights.length > 0 && (
              <div className="mt-6 rounded-xl border border-gold/15 bg-navy/50 p-5">
                <h2 className="text-sm font-semibold text-gold">สิ่งที่ครอบคลุมในบริการนี้</h2>
                <ul className="mt-3 space-y-2.5 text-sm text-cream/90">
                  {service.highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-gold/30 px-6 py-2.5 text-sm font-medium text-cream transition-colors hover:border-gold hover:text-gold"
              >
                ปิดหน้าต่าง
              </button>
              <Link
                href={`/booking?service=${encodeURIComponent(service.slug)}`}
                onClick={() => dialogRef.current?.close()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-7 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-gold-light"
              >
                จองคิวบริการนี้
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
