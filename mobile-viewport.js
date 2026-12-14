'use strict';
// Android tabs can expose a changing bottom inset for the browser toolbar.
// The compact in-browser rail opts out of that variable height; the installed
// app and other platforms keep their normal inset.
if (/\bAndroid\b/i.test(navigator.userAgentData?.platform || navigator.userAgent)) {
  document.documentElement.dataset.androidViewport = '';
}
