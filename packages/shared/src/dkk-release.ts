const DKK_PATCH_REPO = { owner: 'arqhive', name: 'donkey-kong-korean-translation' };
const DKK_PATCH_RELEASE_PATH = `/repos/${DKK_PATCH_REPO.owner}/${DKK_PATCH_REPO.name}/releases/tags/patches`;
const versionedZip = /^(v\d+(?:\.\d+)+[a-z]?)\.zip$/u;

function dkkPatchVersion(name: string, prefix: string): string | undefined {
  return name.startsWith(prefix) ? versionedZip.exec(name.slice(prefix.length))?.[1] : undefined;
}

export { DKK_PATCH_RELEASE_PATH, DKK_PATCH_REPO, dkkPatchVersion };
