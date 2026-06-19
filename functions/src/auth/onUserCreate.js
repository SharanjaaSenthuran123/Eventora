const functions = require('firebase-functions/v1');
const admin = require('firebase-admin');

const db = admin.firestore();

/**
 * Bootstrap users/{uid} when a new Firebase Auth account is created.
 * Role and status are server-owned — clients cannot set them via Firestore rules.
 */
const onUserCreate = functions.auth.user().onCreate(async (user) => {
  const userRef = db.collection('users').doc(user.uid);

  await userRef.set({
    email: user.email || '',
    displayName: user.displayName || '',
    role: 'student',
    departmentId: '',
    preferences: {
      theme: 'system',
    },
    status: 'active',
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  functions.logger.info('User profile created', { uid: user.uid, email: user.email });
});

module.exports = { onUserCreate };
