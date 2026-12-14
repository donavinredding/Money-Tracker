'use strict';

// History entries are only created for open layers. Keep them in sync with
// Close, Cancel, Save, and backdrop clicks as well as the browser's Back action.
(() => {
  const stateKey = 'moneyTrackerOverlayDepth';
  const menus = '.checking-actions, .money-header-disclosure';
  const mobile = matchMedia('(max-width: 768px)');
  const container = document.getElementById('modalContainer');
  const cloud = document.querySelector('.money-backup-dialog');
  const readDepth = state => {
    const value = state?.[stateKey];
    return Number.isInteger(value) && value >= 1 && value <= 8 ? value : 0;
  };
  let depth = readDepth(history.state);
  let returning = false;
  let scheduled = false;
  let drawer;

  function layers() {
    const open = [];
    if (drawer?.classList.contains('active')) {
      open.push(() => {
        const date = app.currentDrawerDate;
        app.closeDrawer();
        if (date) document.querySelector('#calendarGrid [data-calendar-date="' + CSS.escape(date) + '"]')?.focus({preventScroll:true});
      });
    }
    for (const menu of document.querySelectorAll(menus)) {
      if (menu.open && (mobile.matches || !menu.classList.contains('money-header-disclosure'))) {
        open.push(() => {
          menu.open = false;
          menu.querySelector('summary')?.focus({preventScroll:true});
        });
      }
    }
    if (container.querySelector('.modal-overlay.active')) open.push(() => app.closeModal());
    // Ask the native dialog to cancel so it runs its own cleanup, and honors
    // the existing protection against closing during a backup request.
    if (cloud?.open) open.push(() => cloud.dispatchEvent(new Event('cancel', {cancelable:true})));
    return open;
  }

  function sync() {
    scheduled = false;
    if (returning) return;
    const target = layers().length;
    try {
      while (depth < target) {
        history.pushState({...history.state, [stateKey]:depth + 1}, '');
        depth++;
      }
      if (depth > target) {
        history.go(target - depth);
        returning = true;
      }
    } catch {
      // Closing with the visible controls still works in browsers that
      // restrict session history (for example, an embedded preview).
    }
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(sync);
  }

  window.addEventListener('popstate', event => {
    const previous = depth;
    depth = readDepth(event.state);
    if (returning) {
      returning = false;
      schedule();
      return;
    }
    if (depth < previous) {
      let open = layers();
      while (open.length > depth) {
        open.at(-1)();
        const next = layers();
        if (next.length >= open.length) break;
        open = next;
      }
    }
    // Forward into a dismissed overlay never reopens a form or restores data.
    schedule();
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented || cloud?.open) return;
    const close = layers().at(-1);
    if (!close) return;
    event.preventDefault();
    close();
  });

  const observer = new MutationObserver(schedule);
  const attachDrawer = () => {
    const found = document.getElementById('dayDrawer');
    if (found && found !== drawer) {
      drawer = found;
      observer.observe(drawer, {attributes:true, attributeFilter:['class']});
      schedule();
    }
  };
  observer.observe(container, {childList:true});
  if (cloud) observer.observe(cloud, {attributes:true, attributeFilter:['open']});
  // The Calendar creates its drawer on the first tap, rather than on load.
  new MutationObserver(attachDrawer).observe(document.body, {childList:true});
  attachDrawer();
  document.addEventListener('toggle', event => {
    if (event.target.matches?.(menus)) schedule();
  }, true);
  mobile.addEventListener('change', schedule);
  schedule();
})();
