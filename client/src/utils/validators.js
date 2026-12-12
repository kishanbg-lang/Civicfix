export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function validateLoginForm({ email, password }) {
  const errors = {};
  if (!String(email || '').trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

export function validateRegisterForm({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!String(name || '').trim()) {
    errors.name = 'Full name is required.';
  } else if (String(name).trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }

  if (!String(email || '').trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

export function validateComplaintForm({ title, description, category, address, lat, lng }) {
  const errors = {};
  if (!String(title || '').trim()) {
    errors.title = 'Complaint title is required.';
  } else if (String(title).trim().length < 5) {
    errors.title = 'Title should be at least 5 characters.';
  }

  if (!String(description || '').trim()) {
    errors.description = 'Detailed description is required.';
  } else if (String(description).trim().length < 15) {
    errors.description = 'Please provide at least 15 characters describing the issue.';
  }

  if (!String(category || '').trim()) {
    errors.category = 'Please select a category.';
  }

  const hasAddress = Boolean(String(address || '').trim());
  const hasCoords = lat !== '' && lat !== null && lng !== '' && lng !== null;
  if (!hasAddress && !hasCoords) {
    errors.location = 'Please provide a street address, detect GPS, or pick a point on the map.';
  }

  return errors;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file) {
  if (!file) return null;
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Only JPG, JPEG, PNG, and WebP images are supported.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image size must be 5 MB or less.';
  }
  return null;
}
