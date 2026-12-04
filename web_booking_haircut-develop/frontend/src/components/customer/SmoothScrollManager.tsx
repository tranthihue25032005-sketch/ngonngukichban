import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import "../../assets/customer-motion.css";

// Kiểm tra xem sự kiện cuộn chuột có đang nằm bên trong một khung cuộn riêng (Modal, Drawer, ChatWidget, Select...) không
function hasScrollableAncestor(target: EventTarget | null, deltaY: number): boolean {
  let el = target as HTMLElement | null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (
      el.classList?.contains("ant-modal-wrap") ||
      el.classList?.contains("ant-drawer-body") ||
      el.classList?.contains("ant-select-dropdown") ||
      el.classList?.contains("rc-virtual-list-holder")
    ) {
      return true;
    }
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const isScrollable = overflowY === "auto" || overflowY === "scroll";
    if (isScrollable && el.scrollHeight > el.clientHeight + 2) {
      const canScrollDown = deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1;
      const canScrollUp = deltaY < 0 && el.scrollTop > 1;
      if (canScrollDown || canScrollUp) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export default function SmoothScrollManager() {
  const location = useLocation();
  const progressBarRef = useRef<HTMLDivElement>(null);

  // 1. Cuộn mượt quán tính (Momentum Smooth Scroll 60/120fps) + thanh tiến độ vàng đồng
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Tắt CSS scroll-behavior: smooth của Bootstrap để không xung đột với vòng lặp rAF 60fps
    const prevScrollBehavior = document.documentElement.style.scrollBehavior;
    if (!prefersReducedMotion) {
      document.documentElement.style.scrollBehavior = "auto";
    }
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let isAnimating = false;
    let rafId = 0;

    const updateProgressBar = () => {
      if (!progressBarRef.current) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    };

    const tick = () => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      targetY = Math.min(maxScroll, Math.max(0, targetY));

      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.45) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        updateProgressBar();
        isAnimating = false;
        return;
      }

      // Nội suy mượt kiểu Lenis (lerp = 0.095 cho cảm giác lướt nhẹ êm tay)
      currentY += diff * 0.095;
      window.scrollTo(0, currentY);
      updateProgressBar();
      rafId = window.requestAnimationFrame(tick);
    };

    const onWheel = (e: WheelEvent) => {
      if (prefersReducedMotion || e.ctrlKey || e.metaKey) return;
      // Nếu có Ant Design Modal đang mở khóa body hoặc đang cuộn trong khung con -> để trình duyệt tự cuộn
      if (document.body.style.overflow === "hidden") return;
      if (hasScrollableAncestor(e.target, e.deltaY)) return;

      e.preventDefault();
      // Đồng bộ lại vị trí hiện tại nếu người dùng vừa kéo thanh scrollbar bằng tay
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }

      // Chuẩn hóa delta cho cả chuột nấc Windows (line/pixel) lẫn touchpad mượt
      const multiplier = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1;
      const step = Math.max(-240, Math.min(240, e.deltaY * multiplier * 0.95));
      targetY += step;

      if (!isAnimating) {
        isAnimating = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onNativeScroll = () => {
      updateProgressBar();
      if (!isAnimating) {
        currentY = window.scrollY;
        targetY = window.scrollY;
      }
    };

    updateProgressBar();
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onNativeScroll, { passive: true });
    window.addEventListener("resize", updateProgressBar, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.documentElement.style.scrollBehavior = prevScrollBehavior;
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("resize", updateProgressBar);
    };
  }, [location.pathname]);

  // 2. Tự động gắn Scroll Reveal mượt (IntersectionObserver) cho các section & card bên Khách hàng
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("vf-revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -45px 0px" }
    );

    const registerTargets = () => {
      const root = document.querySelector(".customer-motion-scope");
      if (!root) return;

      const blocks = root.querySelectorAll<HTMLElement>(
        "section:not(.vf-no-reveal) .section-head, section:not(.vf-no-reveal) .barber-services .item, section:not(.vf-no-reveal) .col-md-4 > .item, section:not(.vf-no-reveal) .ss-cat-block, section:not(.vf-no-reveal) .about-list li, section:not(.vf-no-reveal) .pricing-menu-list, section:not(.vf-no-reveal) .news .item"
      );

      blocks.forEach((el, index) => {
        if (el.dataset.vfRevealInit === "1") return;
        el.dataset.vfRevealInit = "1";
        el.classList.add("vf-reveal");
        // Tạo hiệu ứng xuất hiện nối tiếp (stagger) gọn đẹp theo nhóm 4
        const delayMs = (index % 4) * 75;
        el.style.transitionDelay = `${delayMs}ms`;
        io.observe(el);
      });

      const imgs = root.querySelectorAll<HTMLElement>(
        "section.about img:not(.about-signature)"
      );
      imgs.forEach((img, index) => {
        if (img.dataset.vfRevealInit === "1") return;
        img.dataset.vfRevealInit = "1";
        img.classList.add("vf-reveal-img");
        img.style.transitionDelay = `${(index % 3) * 110}ms`;
        io.observe(img);
      });
    };

    const initTimer = setTimeout(registerTargets, 120);
    const mo = new MutationObserver(() => {
      registerTargets();
    });
    const scope = document.querySelector(".customer-motion-scope");
    if (scope) {
      mo.observe(scope, { childList: true, subtree: true });
    }

    return () => {
      clearTimeout(initTimer);
      mo.disconnect();
      io.disconnect();
    };
  }, [location.pathname]);

  return (
    <div className="vf-scroll-progress-track" aria-hidden="true">
      <div ref={progressBarRef} className="vf-scroll-progress-bar" />
    </div>
  );
}
