/** Profile helpers — localStorage-backed (replaces Firestore user reads) */
export { getUserProfile, updateUserProfile } from '../services/auth.service.js';
export { getDepartments, getCategories } from '../services/event.service.js';

export const DEPARTMENTS = [];
