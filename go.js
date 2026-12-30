/* Opening any page from an outside link (shared link, search, bookmark) starts on the home page.
   Moving between pages inside the site works normally. */
(function () {
  var s = document.currentScript, home = s && s.getAttribute('data-home');
  try {
    if (sessionStorage.getItem('kin')) return;
    sessionStorage.setItem('kin', '1');
  } catch (e) { return; }
  if (home) location.replace(home);
})();
