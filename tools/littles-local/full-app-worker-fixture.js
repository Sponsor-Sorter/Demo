/* Full-app UI fixture only. Actual CacheStorage/update acceptance runs separately with real workers. */
(() => {
 'use strict';
 if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Local fixture only');
 // Playwright's registration blocker leaves the browser API present. Model the
 // unsupported-worker path explicitly before the owned entry bootstrap runs.
 delete Object.getPrototypeOf(navigator).serviceWorker;
 if('serviceWorker' in navigator)throw Error('Unable to isolate full-app UI fixture');
 window.littlesQAWorkerUnavailable=true;
})();
