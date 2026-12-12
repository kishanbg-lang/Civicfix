/**
 * Placeholder authentication middleware.
 * Will verify Firebase ID tokens using Firebase Admin Auth in upcoming milestones.
 */
export async function verifyAuthToken(req, res, next) {
  return res.status(501).json({
    error: 'Authentication middleware is not implemented yet.',
  });
}

export function requireAdmin(req, res, next) {
  return res.status(501).json({
    error: 'Admin role verification middleware is not implemented yet.',
  });
}
