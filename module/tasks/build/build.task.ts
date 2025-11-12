// Azure Pipelines task SDK utilities
import * as tl from 'azure-pipelines-task-lib';
// Used to run npm scripts synchronously and stream output
import { execSync } from 'child_process';
// File system helpers to read/write the manifest
import { existsSync, readFileSync, writeFileSync } from 'fs';
// Path helpers to resolve candidate manifest locations
import { dirname, resolve } from 'path';

/**
 * Resolve the absolute path to manifest.json at the extension root.
 * Deterministic, no directory walking.
 */
function findManifestPath(): string {
  const repoRoot =
    tl.getVariable('Build.SourcesDirectory') ||
    tl.getVariable('System.DefaultWorkingDirectory') ||
    process.cwd();
    
  const p = resolve(repoRoot, 'manifest.json');
  if (existsSync(p)) return p;
  throw new Error(
    `manifest.json not found at ${p}. ` +
      'Run from repo root or set Build.SourcesDirectory.'
  );
}

/**
 * Read manifest.json and bump only the patch number.
 * Expected version format: MAJOR.MINOR.PATCH (e.g., 1.2.345).
 * Returns both old and new version strings.
 */
function bumpManifestVersion(manifestPath: string): {
  oldVersion: string;
  newVersion: string;
} {
  // Read and parse the manifest file
  const raw = readFileSync(manifestPath, 'utf8');
  const json = JSON.parse(raw);
  const versionValue = json.version;
  // Ensure version exists and is a string
  if (typeof versionValue !== 'string') {
    throw new Error('manifest.json: "version" must be a string');
  }
  // Enforce strict X.X.XXX format
  const match = versionValue.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!match) {
    throw new Error('manifest.json: version must be XX.XX.XXX');
  }
  // Compute next patch version
  const major = match[1];
  const minor = match[2];
  const patch = Number(match[3]);
  const newVersion = `${major}.${minor}.${patch + 1}`;
  // Persist updated version with stable formatting
  json.version = newVersion;
  writeFileSync(manifestPath, JSON.stringify(json, null, 2));
  return { oldVersion: versionValue, newVersion };
}

/**
 * Main task:
 * - Resolve manifest.json
 * - Bump patch version
 * - Run environment-specific build
 * - Report success/failure to Azure Pipelines
 */
async function run() {
  try {
    // Resolve target environment (dev/test/prod). Default to 'dev'.
    const env = tl.getInput('environment', true) || 'dev';
    // Locate manifest and bump version
    const manifestPath = findManifestPath();
    const { oldVersion, newVersion } = bumpManifestVersion(manifestPath);
    
    console.log(
        `Version updated: ${oldVersion} -> ${newVersion}`, 
        `Building Chrome Extension for ${env} ...`
    );
    // Execute the corresponding npm script: npm run build:<env>
    execSync(`npx webpack`, { stdio: 'inherit' });
    tl.setResult(tl.TaskResult.Succeeded, `Build for ${env} completed.`);
  } catch (err: any) {
    tl.setResult(tl.TaskResult.Failed, err.message || String(err));
  }
}

// Kick off the task
run();