import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    jQuery: any;
  }
}

export default function CarouselInit() {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const initCarousels = () => {
      if (typeof window.jQuery === 'undefined') {
        setTimeout(initCarousels, 200);
        return;
      }

      const $ = window.jQuery;

      // Hero slider - with navigation arrows
      const heroCarousel = document.querySelector('.header.slider-fade .owl-carousel');
      if (heroCarousel && !$(heroCarousel).hasClass('owl-loaded')) {
        $(heroCarousel).owlCarousel({
          items: 1,
          loop: true,
          margin: 0,
          nav: true,
          dots: true,
          autoplay: true,
          autoplayTimeout: 3000,
          autoplayHoverPause: true,
          smartSpeed: 800,
          navText: ['<i class="ti-angle-left"></i>', '<i class="ti-angle-right"></i>'],
        });
      }

      // Team carousel
      const teamCarousel = document.querySelector('.team .owl-carousel');
      if (teamCarousel && !$(teamCarousel).hasClass('owl-loaded')) {
        $(teamCarousel).owlCarousel({
          loop: true,
          margin: 30,
          nav: false,
          dots: false,
          autoplay: true,
          autoplayTimeout: 5000,
          smartSpeed: 1500,
          slideBy: 1,
          responsive: { 0: { items: 1 }, 600: { items: 2 }, 1000: { items: 3 } }
        });
      }

      // News carousel
      const newsCarousel = document.querySelector('.news .owl-carousel');
      if (newsCarousel && !$(newsCarousel).hasClass('owl-loaded')) {
        $(newsCarousel).owlCarousel({
          loop: true,
          margin: 30,
          nav: false,
          dots: false,
          autoplay: true,
          autoplayTimeout: 5000,
          smartSpeed: 1500,
          slideBy: 1,
          responsive: { 0: { items: 1 }, 600: { items: 2 }, 1000: { items: 2 } }
        });
      }

      // Testimonials carousel
      const testimonialsCarousel = document.querySelector('.testimonials-box .owl-carousel');
      if (testimonialsCarousel && !$(testimonialsCarousel).hasClass('owl-loaded')) {
        $(testimonialsCarousel).owlCarousel({
          loop: true,
          margin: 0,
          nav: false,
          dots: true,
          autoplay: true,
          autoplayTimeout: 5000,
          smartSpeed: 1500,
          items: 1
        });
      }

      // Clients carousel
      const clientsCarousel = document.querySelector('.clients .owl-carousel');
      if (clientsCarousel && !$(clientsCarousel).hasClass('owl-loaded')) {
        $(clientsCarousel).owlCarousel({
          loop: true,
          margin: 30,
          nav: false,
          dots: false,
          autoplay: true,
          autoplayTimeout: 2000,
          responsive: { 0: { items: 2 }, 600: { items: 3 }, 1000: { items: 4 } }
        });
      }
    };

    setTimeout(initCarousels, 500);
  }, []);

  return null;
}
