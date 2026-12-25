/**
 * Release download counts, as GitHub reports them: cumulative per asset, with
 * no history. Snapshots taken over time are what make a daily trend possible.
 */

/** Summary columns, in CSV order. Every asset falls into exactly one. */
export const DOWNLOAD_KINDS = ["update_checks", "mac_updates", "installers", "server", "other"];

/**
 * - update_checks: `latest.json`, fetched by the app's update check (by default
 *   once per launch). Approximates launches, not devices.
 * - mac_updates: the archive the macOS in-app updater downloads.
 * - installers: desktop packages. The Windows and Linux in-app updaters fetch
 *   these too, so they are not all new installs.
 * - other: signatures, checksums and anything unrecognised.
 */
export function downloadKind(name) {
  if (name === "latest.json") return "update_checks";
  if (/\.(sig|sha256)$/.test(name)) return "other";
  if (name.startsWith("cchv-server")) return "server";
  if (name.endsWith(".app.tar.gz")) return "mac_updates";
  if (/\.(dmg|exe|msi|AppImage|deb|rpm|flatpak)$|portable\.zip$/.test(name)) return "installers";
  return "other";
}

/** One row per asset of every published release; drafts are not public. */
export function assetRows(releases) {
  return releases
    .filter((release) => !release.draft)
    .flatMap((release) =>
      release.assets.map((asset) => ({
        tag: release.tag_name,
        // A re-uploaded asset restarts at 0 under a new id.
        id: asset.id,
        name: asset.name,
        downloads: asset.download_count,
      })),
    );
}

/** Cumulative downloads per kind. */
export function totalsByKind(rows) {
  const totals = Object.fromEntries(DOWNLOAD_KINDS.map((kind) => [kind, 0]));
  for (const row of rows) totals[downloadKind(row.name)] += row.downloads;
  return totals;
}
