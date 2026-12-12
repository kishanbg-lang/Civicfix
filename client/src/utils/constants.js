export const COMPLAINT_CATEGORIES = [
  {
    id: 'potholes',
    value: 'Potholes',
    label: 'Potholes',
    description: 'Damaged road surfaces, craters, and pavement hazards.',
  },
  {
    id: 'garbage',
    value: 'Garbage',
    label: 'Garbage',
    description: 'Overflowing bins, illegal dumping, and uncollected waste.',
  },
  {
    id: 'water-leakage',
    value: 'Water Leakage',
    label: 'Water Leakage',
    description: 'Burst pipelines, leaking valves, and street water wastage.',
  },
  {
    id: 'streetlight',
    value: 'Streetlight Failures',
    label: 'Streetlight Failures',
    description: 'Non-functioning street lamps and dark pedestrian zones.',
  },
  {
    id: 'drainage',
    value: 'Drainage Issues',
    label: 'Drainage Issues',
    description: 'Clogged storm drains, waterlogging, and sewer overflows.',
  },
  {
    id: 'public-safety',
    value: 'Public Safety',
    label: 'Public Safety',
    description: 'Hazardous sidewalks, fallen poles, and urgent civic hazards.',
  },
  {
    id: 'other',
    value: 'Other',
    label: 'Other',
    description: 'Other local civic infrastructure or municipal issues.',
  },
];

// Includes both citizen form labels and Gemini AI category labels from server/services/geminiService.js
export const ALL_CATEGORY_OPTIONS = [
  'Potholes',
  'Road/Pothole',
  'Garbage',
  'Garbage/Sanitation',
  'Water Leakage',
  'Water Supply',
  'Streetlight Failures',
  'Streetlight/Electricity',
  'Drainage Issues',
  'Drainage/Sewerage',
  'Public Safety',
  'Parks & Public Spaces',
  'Traffic & Signals',
  'Other',
];

export const COMPLAINT_STATUSES = [
  'Submitted',
  'In Review',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

// Matches ALLOWED_DEPARTMENTS in server/services/geminiService.js
export const MUNICIPAL_DEPARTMENTS = [
  'Public Works',
  'Sanitation',
  'Water Supply',
  'Electrical',
  'Stormwater & Drainage',
  'Public Safety',
  'Parks & Recreation',
  'Traffic Engineering',
  'General Administration',
];

export const STATUS_BADGE_CLASSES = {
  Submitted: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Review': 'bg-sky-50 text-sky-800 border-sky-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
};

export const PRIORITY_BADGE_CLASSES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  High: 'bg-orange-50 text-orange-800 border-orange-200',
  Critical: 'bg-rose-100 text-rose-800 border-rose-300 font-semibold',
};

export const UNRESOLVED_STATUSES = ['Submitted', 'In Review', 'In Progress'];
