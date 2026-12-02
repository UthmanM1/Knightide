"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/*
  Site-wide motion layer for the 3D design:
  - .reveal elements fade up as they scroll into view
  - .tilt cards lean toward the pointer, with a cursor-follow glow
  - [data-stage] heroes get pointer parallax (sets --px / --py)
  - [data-board] previews tilt with scroll, [data-depth] tiles float at their own depth
  Everything is skipped when the OS or the member's settings ask for reduced motion.
*/
function reduced(el?: Element | null) {
  if (typeof window === "undefined") return true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  return !!el?.closest('[data-reduced-motion="true"]');
}

export default function Effects() {
  const path = usePathname();

  // Scroll reveals, re-scanned on every route change.
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.in)"));
    if (!("IntersectionObserver" in window) || reduced()) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [path]);

  // Pointer tilt + hero parallax via delegation, so new pages need no rebinding.
  useEffect(() => {
    let last: HTMLElement | null = null;
    const reset = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const t = e.target as Element | null;
      const card = t?.closest<HTMLElement>(".tilt") ?? null;
      if (card !== last) {
        reset(last);
        last = card;
      }
      if (card && !reduced(card)) {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", `${((x - 0.5) * 10).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${((0.5 - y) * 10).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      }
      document.querySelectorAll<HTMLElement>("[data-stage]").forEach((st) => {
        if (reduced(st)) return;
        const r = st.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        st.style.setProperty("--px", inside ? ((e.clientX - r.left) / r.width - 0.5).toFixed(3) : "0");
        st.style.setProperty("--py", inside ? ((e.clientY - r.top) / r.height - 0.5).toFixed(3) : "0");
      });
    };
    const leave = () => {
      reset(last);
      last = null;
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, []);

  // Scroll depth for dashboard-style previews.
  useEffect(() => {
    const boards = Array.from(document.querySelectorAll<HTMLElement>("[data-board]"));
    if (!boards.length) return;
    let tick = false;
    const depth = () => {
      tick = false;
      const vh = window.innerHeight;
      const narrow = window.innerWidth <= 860;
      boards.forEach((board) => {
        if (reduced(board) || narrow) {
          board.style.transform = "";
          board.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => (el.style.transform = ""));
          return;
        }
        const r = board.getBoundingClientRect();
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
        board.style.transform = `rotateX(${(7 + p * 4).toFixed(2)}deg)`;
        board.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
          const d = Number(el.dataset.depth) || 0;
          el.style.transform = `translate3d(0, ${(p * d * -0.25).toFixed(1)}px, ${d}px)`;
        });
      });
    };
    const onScroll = () => {
      if (!tick) {
        tick = true;
        requestAnimationFrame(depth);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    depth();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [path]);

  return null;
}
