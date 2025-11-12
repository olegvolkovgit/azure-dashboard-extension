import * as SDK from "azure-devops-extension-sdk";

type Env = "dev" | "stage" | "prod";

function envToBranch(env: Env): string {
  return env === "prod" ? "main" : env;
}

async function getBaseUrls() {
  await SDK.init();
  await SDK.ready();
  // Signal host that the extension view is ready
  await SDK.notifyLoadSucceeded();

  console.log("Extension initialized!");

  const web = SDK.getWebContext();
  const host = SDK.getHost();
  const projectName = web.project?.name;

  if (!projectName) throw new Error("Project is not available");

  const collectionRoot = host.isHosted
    ? `https://dev.azure.com/${host.name}/`
    : `${window.location.origin}/`;
  const buildBase = `${collectionRoot}${projectName}/_apis/build`;
  const token = await SDK.getAccessToken();
  return { buildBase, token };
}

async function getLatestBuildId(
  buildBase: string,
  token: string,
  branch: string
): Promise<number | null> {
  const url =
    `${buildBase}/builds?` +
    `queryOrder=finishTimeDescending&$top=1&` +
    `branchName=refs/heads/${branch}&` +
    `statusFilter=completed&resultFilter=succeeded&` +
    `api-version=7.1-preview.7`;
  
    const resp = await fetch(url, {
    headers: {
       Authorization: `Bearer ${token}` 
      },
  });

  if (!resp.ok) return null;
  const data = await resp.json();
  const build = Array.isArray(data.value) ? data.value[0] : null;
  return build?.id ?? null;
}

async function getArtifactDownloadUrl(
  buildBase: string,
  token: string,
  buildId: number,
  artifactName: string
): Promise<string | null> {
  const url =
    `${buildBase}/builds/${buildId}/artifacts?` +
    `api-version=7.1-preview.5`;
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  const artifacts = Array.isArray(data.value) ? data.value : [];
  const match = artifacts.find((a: any) => a.name === artifactName);
  return match?.resource?.downloadUrl ?? null;
}

function renderCard(env: Env, url: string | null) {
  const container = document.getElementById("app");
  if (!container) return;
  const safeEnv = env.toUpperCase();
  const div = document.createElement("div");
  div.className = `card card-${env}`;
  const button =
    url === null
      ? `<button class="btn" disabled>Not available</button>`
      : `<a class="btn" href="${url}">Download</a>`;
  div.innerHTML = `<h3>${safeEnv}</h3>${button}`;
  container.appendChild(div);
}

async function main() {
  try {
    console.log("getBaseUrls tab should be working");

    const { buildBase, token } = await getBaseUrls();
    const envs: Env[] = ["dev", "stage", "prod"];
    for (const env of envs) {
      const branch = envToBranch(env);
      const buildId = await 
      
      getLatestBuildId(buildBase, token, branch);
      if (!buildId) {
        renderCard(env, null);
        continue;
      }
      const url = await getArtifactDownloadUrl(
        buildBase,
        token,
        buildId,
        `dist-${env}`
      );
      renderCard(env, url);
    }
  } catch (e) {
    const container = document.getElementById("app");
    if (container) {
      container.innerHTML = `<pre>${String(e)}</pre>`;
    }
  }
}

main();

