const CONTAINER = "GTM-K34JNJ3V";

/**
 * Google's tag, as an inline script for <head>. It is skipped on the page that
 * resets passwords: the address has a secret token, and Analytics sends addresses.
 */
export const analyticsScript = `if (location.pathname !== "/redefinir-senha") {
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag("js", new Date());
  var tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtm.js?id=${CONTAINER}";
  document.head.append(tag);
}`;
