/**
 * JS TRANSPORTATION — CENTRAL VERIFIED BUSINESS & INTEGRATION CONFIG
 * All business facts, metrics, partner brands, and legal details verified from https://jstranskc.com
 */

export const JS_CONFIG = {
  company: {
    name: 'JS Transportation',
    legalName: 'JS Transportation LLC',
    tagline: 'Visibility. Reliability. Trust.',
    motto: 'Old School Trucking. Built By Drivers. Proven By Miles.',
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
    privacyUrl: 'privacy.html',
  },

  /**
   * Verified company statistics (strictly matching https://jstranskc.com)
   */
  stats: [
    { value: 17, suffix: '+', label: 'Years in Operation', detail: 'Family-owned since 2008' },
    { value: 48, suffix: '', label: 'States Covered', detail: 'Nationwide OTR reach' },
    { value: 40, suffix: '+', label: 'Trucks', detail: 'Modern asset-based fleet' },
    { value: 75, suffix: '+', label: 'Trailers', detail: '53ft Dry Van & Reefer' },
    { value: 40, suffix: '+', label: 'Drivers', detail: '90% driver retention' },
    { value: 100, suffix: 'M+', label: 'Miles Driven', detail: '4M+ miles hauled yearly · 98% on-time' },
  ],

  /**
   * Verified enterprise shipper & partner brand logos featured on jstranskc.com
   */
  partners: [
    { name: 'FedEx', logo: 'assets/images/partners/logo-fedex.svg' },
    { name: 'Ford', logo: 'assets/images/partners/logo-ford.svg' },
    { name: 'General Mills', logo: 'assets/images/partners/logo-general-mills.svg' },
    { name: 'Georgia-Pacific', logo: 'assets/images/partners/logo-georgia-pacific.svg' },
    { name: 'Goodyear', logo: 'assets/images/partners/logo-goodyear.svg' },
    { name: 'Grainger', logo: 'assets/images/partners/logo-grainger.svg' },
    { name: 'Haribo', logo: 'assets/images/partners/logo-haribo.svg' },
    { name: 'Whirlpool', logo: 'assets/images/partners/logo-whirlpool.svg' },
    { name: 'Volvo', logo: 'assets/images/partners/logo-volvo.svg' },
    { name: 'Unilever', logo: 'assets/images/partners/logo-unilever.svg' },
    { name: 'Ulta Beauty', logo: 'assets/images/partners/logo-ulta.svg' },
    { name: 'Alcon', logo: 'assets/images/partners/logo-alcon.svg' },
  ],

  /**
   * Verified core industries served on jstranskc.com
   */
  industries: [
    'Animal Health',
    'Food & Beverage',
    'Retail Distribution',
    'Refrigerated Freight',
    'Manufacturing',
    'Asset-Based 3PL',
  ],

  /**
   * External Integration Endpoints
   * Preserves original jstranskc.com submission architecture.
   */
  integrations: {
    forms: {
      mode: 'hybrid',
      quoteEndpoint: '',
      contactEndpoint: '',
      driverEndpoint: '',
      recipientEmail: 'info@jstranskc.com',
    },
    tracking: {
      providerName: 'CTL Dispatch',
      portalBaseUrl: 'https://dashboard.ctldispatch.com/track/',
      requiresLiveToken: true,
    },
  },

  /**
   * Primary Navigation Routes (matching jstranskc.com + Technology visibility portal)
   */
  nav: [
    { id: 'home', label: 'Home', href: 'index.html', hudName: 'HOME // KANSAS CITY HQ' },
    { id: 'about', label: 'About Us', href: 'about.html', hudName: 'ABOUT // EST. 2008' },
    { id: 'services', label: 'Services', href: 'services.html', hudName: 'SERVICES // 48 STATES' },
    { id: 'technology', label: 'Technology', href: 'technology.html', hudName: 'VISIBILITY // LIVE GPS' },
    { id: 'drive', label: 'Drive With Us', href: 'drive.html', hudName: 'RECRUITING // 3 PATHS' },
    { id: 'blog', label: 'Blog', href: 'blog.html', hudName: 'INSIGHTS // KC FREIGHT' },
    { id: 'contact', label: 'Contact', href: 'contact.html', hudName: 'DISPATCH // 24/7 LIVE' },
  ],
};
