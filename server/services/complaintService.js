/**
 * Placeholder Firestore complaint persistence service.
 * Will use getFirestoreDb() from ../config/firebaseAdmin.js.
 */
export async function listComplaints() {
  const error = new Error('Complaint listing service is not implemented yet.');
  error.statusCode = 501;
  throw error;
}

export async function createComplaint() {
  const error = new Error('Complaint creation service is not implemented yet.');
  error.statusCode = 501;
  throw error;
}
