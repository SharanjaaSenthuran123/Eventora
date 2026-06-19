const AUTH_ERROR_MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  EMAIL_IN_USE: 'An account with this email already exists.',
  USER_NOT_FOUND: 'No account found with this email.',
  WRONG_PASSWORD: 'Incorrect password. Please try again.',
  USER_DISABLED: 'This account has been disabled.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/operation-not-allowed': 'Email/password sign-in is not enabled.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/missing-password': 'Please enter your password.',
};

export function getAuthErrorMessage(error) {
  if (!error?.code) {
    return error?.message || 'Something went wrong. Please try again.';
  }
  return AUTH_ERROR_MESSAGES[error.code] || 'Something went wrong. Please try again.';
}

export function getFirestoreErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'You do not have permission to perform this action.';
  }
  return error?.message || 'Failed to save changes. Please try again.';
}
