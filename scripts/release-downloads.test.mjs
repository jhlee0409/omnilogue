import { describe, expect, it } from "vitest";
import { assetRows, downloadKind, totalsByKind } from "./release-downloads.mjs";

const APP = "Claude.Code.History.Viewer";

describe("downloadKind", () => {
  it.each([
    ["latest.json", "update_checks"],
    [`${APP}_universal.app.tar.gz`, "mac_updates"],
    [`${APP}_2.2.6_universal.dmg`, "installers"],
    [`${APP}_2.2.6_x64-setup.exe`, "installers"],
    [`${APP}_2.2.6_x64-portable.zip`, "installers"],
    [`${APP}_2.2.6_amd64.AppImage`, "installers"],
    [`${APP}_2.2.6_x86_64.flatpak`, "installers"],
    ["cchv-server-windows-x64.zip", "server"],
    [`${APP}_universal.app.tar.gz.sig`, "other"],
    [`${APP}_2.2.6_x64-setup.exe.sig`, "other"],
    ["CHECKSUMS.sha256", "other"],
  ])("%s is %s", (name, kind) => {
    expect(downloadKind(name)).toBe(kind);
  });
});

describe("assetRows and totalsByKind", () => {
  const asset = (id, name, download_count) => ({ id, name, download_count });
  const releases = [
    { tag_name: "v3-draft", draft: true, assets: [asset(1, "latest.json", 100)] },
    { tag_name: "v2", draft: false, assets: [asset(2, "latest.json", 7), asset(3, "a.dmg", 2)] },
    { tag_name: "v1", draft: false, assets: [asset(4, "latest.json", 5)] },
  ];

  it("sums across releases and leaves drafts out", () => {
    const rows = assetRows(releases);
    expect(rows.map((row) => row.id)).toEqual([2, 3, 4]);
    expect(totalsByKind(rows)).toEqual({
      update_checks: 12,
      mac_updates: 0,
      installers: 2,
      server: 0,
      other: 0,
    });
  });
});
