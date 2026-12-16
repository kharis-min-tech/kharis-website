/**
 * Refuse to store a media address that only resolves where it was saved.
 *
 * Studio's uploader deliberately writes a local address in development: with
 * no R2 credentials the file goes into the local Miniflare bucket and
 * `branchImagePublicUrl` returns `http://localhost:3002/api/media/<key>`, so a
 * developer can work without touching the real bucket. The sites do the
 * reverse for the same reason, rewriting a stored `images.kharis.org` address
 * to that proxy while `NODE_ENV === "development"`.
 *
 * What makes it a hazard is that a local Studio reads and writes the same
 * Supabase project as the deployed one. Saving then persists an address that
 * resolves on exactly one computer, and the file it names was never uploaded
 * anywhere else, so there is nothing to repoint it at later. One such address
 * reached `site_contents_*` this way.
 *
 * This is checked on the payload a save is changing, never on the state it
 * carries forward, so an address already stored cannot wedge every later save
 * of an unrelated section.
 */

/** Schemes worth inspecting. Anything else is prose, a relative path, or a data URI. */
const INSPECTED = /^(https?:|blob:|file:)/i;

function isPrivateIPv4(hostname: string): boolean {
  const parts = hostname.split(".");
  if (parts.length !== 4) return false;
  const octets = parts.map((part) => (/^\d{1,3}$/.test(part) ? Number(part) : NaN));
  if (octets.some((octet) => Number.isNaN(octet) || octet > 255)) return false;
  const [a, b] = octets as [number, number, number, number];
  if (a === 127 || a === 0) return true;
  if (a === 10) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

/** Why this address is local-only, or null if a visitor can load it. */
export function localOnlyReason(value: string): string | null {
  const trimmed = value.trim();
  if (!INSPECTED.test(trimmed)) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol === "blob:" || url.protocol === "file:") {
    return "it is a browser or filesystem address, not an uploaded file";
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return "it points at localhost";
  if (hostname === "::1") return "it points at localhost";
  if (hostname.endsWith(".local")) return "it points at a name only this network resolves";
  if (isPrivateIPv4(hostname)) return "it points at a private network address";
  return null;
}

export type LocalOnlyAddress = { path: string; url: string; reason: string };

/** Every local-only address in a saved payload, with the field it sits in. */
export function localOnlyAddresses(value: unknown, path = ""): LocalOnlyAddress[] {
  if (typeof value === "string") {
    const reason = localOnlyReason(value);
    return reason ? [{ path: path || "(value)", url: value.trim(), reason }] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => localOnlyAddresses(item, `${path}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      localOnlyAddresses(item, path ? `${path}.${key}` : key),
    );
  }
  return [];
}

/**
 * Throw if a payload carries one, with a message Studio shows the editor as
 * it is. It names the field, because a spotlight or a gallery holds several
 * addresses and only one of them is usually the problem.
 */
export function assertNoLocalOnlyAddresses(value: unknown, what: string): void {
  const [first, ...rest] = localOnlyAddresses(value, what);
  if (!first) return;
  const more = rest.length ? ` (and ${rest.length} more)` : "";
  throw new Error(
    `Upload this from the deployed Studio rather than a local one: ${first.path} is “${first.url}”, and ${first.reason}, so nobody else can load it${more}.`,
  );
}
