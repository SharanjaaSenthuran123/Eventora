const admin = require('firebase-admin');

admin.initializeApp();

const { onUserCreate } = require('./src/auth/onUserCreate');

exports.onUserCreate = onUserCreate;
