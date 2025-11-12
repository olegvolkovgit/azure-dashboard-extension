import * as azdev from "azure-devops-node-api";

export async function uploadArtifact(artifactPath: string, env: string) {
  const orgUrl = process.env["SYSTEM_COLLECTIONURI"];
  const sysToken = process.env["SYSTEM_ACCESSTOKEN"];
  const pat = process.env["AZDO_PAT"] || process.env["ADO_PAT"];

  if (!orgUrl) {
    throw new Error(
      "SYSTEM_COLLECTIONURI is not set. Run inside Azure Pipelines."
    );
  }

  let authHandler = null;
  if (sysToken) {
    // System.AccessToken (OAuth) from the running pipeline
    authHandler = azdev.getBearerHandler(sysToken);
  } else if (pat) {
    // Local/dev fallback using a PAT
    authHandler = azdev.getPersonalAccessTokenHandler(pat);
  } else {
    throw new Error(
      "No token available. In YAML, pass env: SYSTEM_ACCESSTOKEN: "
        + "$(System.AccessToken) or set AZDO_PAT for local runs."
    );
  }

  const connection = new azdev.WebApi(orgUrl, authHandler);
  const buildApi = await connection.getBuildApi();

  const project = process.env["SYSTEM_TEAMPROJECT"];
  const buildIdStr = process.env["BUILD_BUILDID"];
  if (!project) throw new Error("SYSTEM_TEAMPROJECT is not set.");
  if (!buildIdStr) throw new Error("BUILD_BUILDID is not set.");
  const buildId = Number(buildIdStr);
  if (!Number.isFinite(buildId)) throw new Error("BUILD_BUILDID is invalid.");

  await buildApi.createArtifact(
    {
      name: `dist-${env}`,
      resource: {
        type: "Container",
        data: artifactPath,
      },
    },
    project,
    buildId
  );
}
