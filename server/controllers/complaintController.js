import {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  listAllComplaintsAdmin,
  updateComplaintStatus,
} from '../services/complaintService.js';

export async function createComplaintHandler(req, res, next) {
  try {
    const { title, description, category, location, photoUrl } = req.body || {};

    const complaint = await createComplaint({
      user: req.user,
      title,
      description,
      category,
      location,
      photoUrl,
    });

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      complaint,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyComplaintsHandler(req, res, next) {
  try {
    const { page, limit } = req.query;
    const result = await getMyComplaints(req.user.uid, { page, limit });
    return res.status(200).json({
      complaints: result.complaints,
      count: result.complaints.length,
      total: result.total,
      ...(result.page !== undefined
        ? {
            page: result.page,
            limit: result.limit,
            totalPages: result.totalPages,
          }
        : {}),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getComplaintByIdHandler(req, res, next) {
  try {
    const complaint = await getComplaintById(req.params.id, req.user);
    return res.status(200).json({ complaint });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminComplaintsHandler(req, res, next) {
  try {
    const { status, priority, category, department, page, limit } = req.query;
    const result = await listAllComplaintsAdmin({
      status,
      priority,
      category,
      department,
      page,
      limit,
    });
    return res.status(200).json({
      complaints: result.complaints,
      count: result.complaints.length,
      total: result.total,
      ...(result.page !== undefined
        ? {
            page: result.page,
            limit: result.limit,
            totalPages: result.totalPages,
          }
        : {}),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateComplaintStatusHandler(req, res, next) {
  try {
    const { status, priority, department, category, note } = req.body || {};
    const complaint = await updateComplaintStatus(req.params.id, req.user, {
      status,
      priority,
      department,
      category,
      note,
    });

    return res.status(200).json({
      message: 'Complaint status updated successfully.',
      complaint,
    });
  } catch (err) {
    return next(err);
  }
}
