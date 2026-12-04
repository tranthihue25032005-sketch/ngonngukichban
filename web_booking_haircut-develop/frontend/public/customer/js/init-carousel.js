// Initialize owl carousel for Hero slider using vanilla JS
document.addEventListener('DOMContentLoaded', function() {
  // Wait for jQuery to be ready
  function initCarousels() {
    if (typeof jQuery === 'undefined') {
      setTimeout(initCarousels, 100);
      return;
    }
    var $ = jQuery;
    
    // Hero slider
    var heroCarousel = document.querySelector('.header.slider-fade .owl-carousel');
    if (heroCarousel) {
      $(heroCarousel).owlCarousel({
        items: 1,
        loop: true,
        margin: 0,
        nav: false,
        dots: true,
        autoplay: true,
        autoplayTimeout: 5000,
        autoplayHoverPause: true,
        smartSpeed: 1000,
        fluidSpeed: true,
        responsiveRefreshRate: 100,
      });
    }
    
    // Team carousel
    var teamCarousel = document.querySelector('.team .owl-carousel');
    if (teamCarousel && !$(teamCarousel).hasClass('owl-carousel-initialized')) {
      $(teamCarousel).addClass('owl-carousel-initialized');
      $(teamCarousel).owlCarousel({
        loop: true,
        margin: 30,
        nav: false,
        dots: false,
        autoplay: true,
        autoplayTimeout: 3000,
        responsive: {
          0: { items: 1 },
          600: { items: 2 },
          1000: { items: 4 }
        }
      });
    }
    
    // News carousel
    var newsCarousel = document.querySelector('.news .owl-carousel');
    if (newsCarousel && !$(newsCarousel).hasClass('owl-carousel-initialized')) {
      $(newsCarousel).addClass('owl-carousel-initialized');
      $(newsCarousel).owlCarousel({
        loop: true,
        margin: 30,
        nav: false,
        dots: false,
        autoplay: true,
        autoplayTimeout: 4000,
        responsive: {
          0: { items: 1 },
          600: { items: 2 },
          1000: { items: 3 }
        }
      });
    }
    
    // Testimonials carousel
    var testimonialsCarousel = document.querySelector('.testimonials-box .owl-carousel');
    if (testimonialsCarousel && !$(testimonialsCarousel).hasClass('owl-carousel-initialized')) {
      $(testimonialsCarousel).addClass('owl-carousel-initialized');
      $(testimonialsCarousel).owlCarousel({
        loop: true,
        margin: 0,
        nav: false,
        dots: true,
        autoplay: true,
        autoplayTimeout: 5000,
        items: 1
      });
    }
    
    // Clients carousel
    var clientsCarousel = document.querySelector('.clients .owl-carousel');
    if (clientsCarousel && !$(clientsCarousel).hasClass('owl-carousel-initialized')) {
      $(clientsCarousel).addClass('owl-carousel-initialized');
      $(clientsCarousel).owlCarousel({
        loop: true,
        margin: 30,
        nav: false,
        dots: false,
        autoplay: true,
        autoplayTimeout: 2000,
        responsive: {
          0: { items: 2 },
          600: { items: 3 },
          1000: { items: 5 }
        }
      });
    }
  }
  
  initCarousels();
});
