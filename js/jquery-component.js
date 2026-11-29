/* ==========================================================================
   ONLY jQuery-Powered Component: Accessible FAQ Accordion
   All other portal features (AJAX, filtering, validation, storage, routing)
   are implemented strictly in Vanilla ES6+ JavaScript.
   ========================================================================== */

(function ($) {
  'use strict';

  $(function () {
    const $triggers = $('.js-faq-trigger');
    if (!$triggers.length) {
      return;
    }

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReducedMotion ? 0 : 200;

    $triggers.on('click', function () {
      const $btn = $(this);
      const isExpanded = $btn.attr('aria-expanded') === 'true';
      const panelId = $btn.attr('aria-controls');
      const $panel = $('#' + panelId);
      const $icon = $btn.find('.faq-icon');

      if (isExpanded) {
        $btn.attr('aria-expanded', 'false');
        $icon.text('+');
        $panel.stop(true, true).slideUp(duration, function () {
          $panel.attr('hidden', true);
        });
      } else {
        $btn.attr('aria-expanded', 'true');
        $icon.text('−');
        $panel.removeAttr('hidden').hide().stop(true, true).slideDown(duration);
      }
    });

    // Keyboard arrow navigation between FAQ accordion buttons
    $triggers.on('keydown', function (event) {
      const currentIndex = $triggers.index(this);
      let nextIndex = -1;

      if (event.key === 'ArrowDown') {
        nextIndex = (currentIndex + 1) % $triggers.length;
      } else if (event.key === 'ArrowUp') {
        nextIndex = (currentIndex - 1 + $triggers.length) % $triggers.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = $triggers.length - 1;
      }

      if (nextIndex !== -1) {
        event.preventDefault();
        $triggers.eq(nextIndex).trigger('focus');
      }
    });
  });
})(window.jQuery);
