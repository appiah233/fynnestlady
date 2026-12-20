const deploymentId = /^dpl_[A-Za-z0-9]+$/;
const commitSha = /^[0-9a-f]{40}$/i;

function requireCondition(ok, message) {
  if (!ok) throw new Error(message);
}

export function deploymentHostname(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.pathname === '/' && !url.search && !url.hash &&
        !url.username && !url.password && !url.port) return url.hostname;
  } catch {
    // A missing or malformed deployment origin cannot identify a deployment.
  }
  return null;
}

export function verifyDeploymentRecord(record, status, { id, captured }) {
  requireCondition(String(record?.id) === id && record.environment === 'Production' && commitSha.test(record.sha),
    'GitHub does not confirm this deployment is a Production deployment with a valid commit SHA');
  const url = status?.environment_url || status?.target_url || '';
  requireCondition(status?.state === 'success' && status.environment === record.environment && deploymentHostname(url),
    'GitHub deployment status does not confirm a successful Production deployment URL');
  if (captured) {
    requireCondition(String(captured.id) === id && String(captured.statusId) === String(status.id) &&
      captured.sha === record.sha && captured.environment === record.environment && captured.url === url,
    'Failed smoke artifact does not match the GitHub deployment and status records');
  }
  return { id, sha: record.sha, environment: record.environment, url };
}

export function requireVerifiedPrior({ workflowEvent, workflowRef, previousId, confirmed }) {
  requireCondition(workflowEvent === 'workflow_dispatch',
    'Automatic rollback held: no trusted immediately previous live deployment record is available; operator review is required');
  requireCondition(workflowRef === 'refs/heads/main', 'Manual rollback is restricted to the trusted main ref');
  requireCondition(confirmed === true && deploymentId.test(previousId),
    'Manual rollback requires a rollback-eligible deployment ID and confirmation that it was immediately previous live');
  return previousId;
}

// Match the immutable deployment URL captured by the failed smoke run, not the
// newest build with the same commit, or a domain whose target might have moved.
export function selectRollbackCandidate(deployments, eligibleTargets, context, canonicalHost, priorId) {
  const hostname = deploymentHostname(context.url);
  requireCondition(hostname && hostname !== canonicalHost, 'Failed deployment must have an immutable HTTPS deployment URL');
  const isReadyProduction = deployment => deployment?.target === 'production' &&
    deployment.readyState === 'READY' && typeof deployment.url === 'string' &&
    deploymentId.test(deployment.uid) && !deployment.deleted;
  const matches = deployments.filter(deployment => isReadyProduction(deployment) && deployment.url.toLowerCase() === hostname);
  requireCondition(matches.length === 1, 'Failed deployment URL does not identify one ready production deployment');
  const failed = matches[0];
  requireCondition(commitSha.test(context.sha) && String(failed.meta?.githubCommitSha || '').toLowerCase() === context.sha.toLowerCase(),
    'Failed deployment URL and GitHub commit SHA do not match');

  requireCondition(deploymentId.test(priorId) && priorId !== failed.uid, 'Previous live deployment must differ from the failed deployment');
  const previousMatches = eligibleTargets.filter(deployment => isReadyProduction(deployment) && deployment.uid === priorId);
  requireCondition(previousMatches.length === 1, 'The selected previous live deployment is not a verified READY production rollback candidate for this project');
  const previous = previousMatches[0];
  const previousSha = String(previous.meta?.githubCommitSha || '');
  requireCondition(commitSha.test(previousSha), 'Previous deployment commit SHA is unavailable; cannot verify rollback compatibility');
  return { failedId: failed.uid, previousId: previous.uid, previousSha };
}

export function verifyAliasTarget(alias, expectedHost, expectedProject, expectedDeployment) {
  requireCondition(alias?.alias?.toLowerCase() === expectedHost &&
    alias.projectId === expectedProject && !alias.redirect && !alias.redirectStatusCode && !alias.deletedAt &&
    alias.deploymentId === expectedDeployment && deploymentId.test(expectedDeployment),
  'Canonical production alias does not point to the expected deployment in the configured project');
}

export function verifyMigrationCompatibility(comparison) {
  // GitHub limits the comparison file list to 300 files; its absence or
  // reaching the cap is not evidence that migrations were unchanged.
  requireCondition(['ahead', 'identical'].includes(comparison?.status) && Array.isArray(comparison.files) &&
    comparison.files.length < 300 && comparison.files.every(file => typeof file?.filename === 'string' &&
      file.filename.length > 0 && (file.status !== 'renamed' || (typeof file.previous_filename === 'string' && file.previous_filename.length > 0))),
  'Cannot verify the full forward deployment file comparison; human data-compatibility review is required');
  const migrations = comparison.files.flatMap(file => [file.filename, file.previous_filename])
    .filter(path => typeof path === 'string' && /^supabase\/migrations\//i.test(path));
  requireCondition(migrations.length === 0, `Database migrations changed after the previous production deployment (${migrations.join(', ')}); human data-compatibility review is required`);
}

// Dependency injection keeps the deployment decision testable without real
// credentials, network requests, or any mutation of production traffic.
export async function executeRollback({ canonicalHost, projectId, failedId, previousId, canonicalAlias, rollbackTo, verifyHealth }) {
  verifyAliasTarget(await canonicalAlias(), canonicalHost, projectId, failedId);
  await rollbackTo(previousId);
  const status = await verifyHealth();
  verifyAliasTarget(await canonicalAlias(), canonicalHost, projectId, previousId);
  return status;
}
