/**
 * JS TRANSPORTATION — CENTRAL VERIFIED BUSINESS & INTEGRATION CONFIG
 * All business facts verified from https://jstranskc.com
 */

export const JS_CONFIG = {
  company: {
    name: 'JS Transportation',
    tagline: 'Visibility. Reliability. Trust.',
    foundedYear: 2008,
    headquarters: {
      street: '9327 Woodend Rd',
      cityStateZip: 'Edwardsville, KS 66111',
      metro: 'Kansas City Metro',
      coords: '39.0603° N, 94.8194° W',
      mapsUrl: 'https://maps.google.com/?q=9327+Woodend+Rd,+Edwardsville,+KS+66111',
    },
    authority: {
      usdot: '1721987',
      mc: '633631',
      mbeCertified: true,
    },
    contact: {
      phoneDisplay: '(913) 422-6657',
      phoneHref: 'tel:+19134226657',
      recruitSmsDisplay: '(913) 270-0447',
      recruitSmsHref: 'sms:+19132700447?&body=DRIVE',
      email: 'info@jstranskc.com',
      emailHref: 'mailto:info@jstranskc.com',
      officeHours: 'Mon–Fri · 9:00 AM – 5:00 PM CST',
      dispatchHours: 'Dispatch Available 24 / 7',
    },
    social: {
      facebook: 'https://www.facebook.com/JSTKC2008/',
      linkedin: 'https://www.linkedin.com/company/jstranskc/',
    },
    privacyUrl: 'https://jstranskc.com/privacy-policy/',
  },

  /**
   * Verified company statistics (strictly matching original website & brief)
   */
  stats: [
    { value: 17, suffix: '+', label: 'Years in Operation', detail: 'Family-owned since 2008' },
    { value: 48, suffix: '', label: 'States Covered', detail: 'Nationwide OTR reach' },
    { value: 40, suffix: '+', label: 'Trucks', detail: 'Modern asset-based fleet' },
    { value: 75, suffix: '+', label: 'Trailers', detail: '53ft Dry Van & Reefer' },
    { value: 40, suffix: '+', label: 'Drivers', detail: 'Experienced professionals' },
    { value: 100, suffix: 'M+', label: 'Miles Driven', detail: 'Proven across America' },
  ],

  /**
   * External Integration Endpoints
   * Preserves original jstranskc.com submission architecture.
   * To connect live production form delivery or CTL Dispatch tracking API:
   *  - Set `mode: 'endpoint'` and supply your live WordPress/Webhook/Formspree URL.
   *  - Never commit private API keys to client-side files; proxy authenticated calls server-side.
   */
  integrations: {
    forms: {
      mode: 'hybrid', // 'hybrid' validates & attempts configured endpoint or confirms via structured mailto fallback
      quoteEndpoint: '', // e.g. 'https://jstranskc.com/wp-json/jst/v1/quote' (original HTML posted to https://jstranskc.com/contact/)
      contactEndpoint: '', // e.g. 'https://jstranskc.com/wp-json/jst/v1/contact'
      driverEndpoint: '', // e.g. 'https://jstranskc.com/wp-json/jst/v1/driver-application'
      recipientEmail: 'info@jstranskc.com',
    },
    tracking: {
      providerName: 'CTL Dispatch',
      portalBaseUrl: 'https://dashboard.ctldispatch.com/track/',
      requiresLiveToken: true,
    },
  },

  /**
   * Primary Navigation Routes
   */
  nav: [
    { id: 'home', label: 'Home', href: 'index.html', hudName: 'HOME // KANSAS CITY HQ' },
    { id: 'about', label: 'About Us', href: 'about.html', hudName: 'ABOUT // EST. 2008' },
    { id: 'services', label: 'Services', href: 'services.html', hudName: 'SERVICES // 48 STATES' },
    { id: 'technology', label: 'Technology', href: 'technology.html', hudName: 'VISIBILITY // LIVE GPS' },
    { id: 'drive', label: 'Drive With Us', href: 'drive.html', hudName: 'RECRUITING // 3 PATHS' },
    { id: 'contact', label: 'Contact', href: 'contact.html', hudName: 'DISPATCH // 24/7 LIVE' },
  ],
};
