/* ═══════════════════════════════════════════════════════════════
   SEO.jsx — Dynamic <head> meta tag management
   Uses react-helmet-async for per-page SEO control.
   Dashboard routes are excluded from indexing.
   ═══════════════════════════════════════════════════════════════ */
import { Helmet } from 'react-helmet-async';

const SITE_NAME = 'BOGU Diagnostics Medical Diagnostic Center';
const BASE_URL = 'https://www.BOGUDiagnostics.com';
const DEFAULT_IMAGE = `${BASE_URL}/og-image.jpg`;
const PHONE = '+234 916 997 0038';
const ADDRESS = '85 Aker road, Off Iwore, Port Harcourt, Rivers State, Nigeria';

/**
 * SEO component for public-facing pages.
 * @param {Object} props
 * @param {string} props.title - Page title (appended with site name)
 * @param {string} props.description - Meta description (150-160 chars ideal)
 * @param {string} [props.path] - URL path (e.g. '/' or '/services')
 * @param {string} [props.type] - OG type (default: 'website')
 * @param {string} [props.image] - OG image URL
 * @param {Object} [props.schema] - Additional JSON-LD structured data
 * @param {boolean} [props.noIndex] - Set true for pages that should not be indexed
 */
const SEO = ({
  title,
  description,
  path = '/',
  type = 'website',
  image = DEFAULT_IMAGE,
  schema = null,
  noIndex = false,
}) => {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const url = `${BASE_URL}${path}`;

  return (
    <Helmet>
      {/* Primary */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />

      {/* Robots */}
      {noIndex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      )}

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_NG" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={url} />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {/* Geo Tags */}
      <meta name="geo.region" content="NG-RI" />
      <meta name="geo.placename" content="Port Harcourt" />
      <meta name="geo.position" content="4.8156;7.0498" />

      {/* Contact */}
      <meta name="contact" content="info@BOGUDiagnostics.com" />
      <meta name="phone" content={PHONE} />
      <meta name="address" content={ADDRESS} />

      {/* Additional structured data */}
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      )}
    </Helmet>
  );
};

export default SEO;
