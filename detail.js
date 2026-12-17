// Keep the original search when returning from a listing on this site.
if (document.referrer) {
  const from = new URL(document.referrer);
  const home = new URL("../../", location.href);
  if (from.origin === home.origin && from.pathname === home.pathname) {
    document.querySelectorAll('a[href="../../#listings"]').forEach((link) => {
      link.search = from.search;
    });
  }
}
