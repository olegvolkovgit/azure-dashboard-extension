import { execSync } from "child_process";
import * as path from "path";
import * as fs from "fs";
import AdmZip from "adm-zip";

const branch = process.env["BUILD_SOURCEBRANCHNAME"]; // dev, stage, main
const repoPath = process.env["BUILD_SOURCESDIRECTORY"];

if (!repoPath) throw new Error("BUILD_SOURCESDIRECTORY is not set");

const distPath = path.join(repoPath, "dist");
const buildCmd = `npm run build:${branch}`;


console.log(`🔧 Building Chrome Extension for branch: ${branch}`);
execSync(buildCmd, { cwd: repoPath, stdio: "inherit" });

if (!fs.existsSync(distPath)) throw new Error("dist not found after build");

const zip = new AdmZip();
zip.addLocalFolder(distPath);
const artifactName = `dist-${branch}.zip`;
const artifactPath = path.join(repoPath, artifactName);
zip.writeZip(artifactPath);
console.log(`📦 Created artifact: ${artifactPath}`);

// TODO: upload via REST API (artifactUploader.ts)
