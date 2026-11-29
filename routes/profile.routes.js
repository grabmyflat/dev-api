const express = require('express');
const router = express.Router();

const {
  getProfile,
  addProfile,
  updateProfile
} = require('../controllers/profile.controller');

const authMiddleware = require('../middleware/auth.middleware');

router.get('/getProfile', authMiddleware, getProfile);

router.post('/addProfile', authMiddleware, addProfile);

router.put('/updateProfile', authMiddleware, updateProfile);

module.exports = router;