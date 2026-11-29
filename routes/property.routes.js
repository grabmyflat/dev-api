const express = require('express');
const multer = require('multer');
const storage = require('../config/cloudinaryStorage');
const router = express.Router();

const upload = multer({ storage });

const {
  addProperty,
  updateProperty,
  getPropertiesByCity,
  getPropertyById,
  getOwnerProperties,
  getPropertyByGender,
  getPropertyByRent,
  searchProperties
} = require('../controllers/property.controller');

const authMiddleware = require('../middleware/auth.middleware');

/**
 * @swagger
 * /api/properties/addProperty:
 *   post:
 *     summary: Add a new property listing
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       201:
 *         description: Property added successfully
 */
router.post('/addProperty', authMiddleware, addProperty);

/**
 * @swagger
 * /api/properties/updateProperty:
 *   put:
 *     summary: Update an existing property by propertyId
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: propertyId
 *         required: false
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Property updated successfully
 */
router.put('/updateProperty', authMiddleware, updateProperty);

/**
 * @swagger
 * /api/properties/getPropertiesByCity:
 *   get:
 *     summary: Get active properties by city
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: city
 *         required: true
 *         schema:
 *           type: string
 *         example: Chennai
 *     responses:
 *       200:
 *         description: List of properties in the city
 */
router.get('/getPropertiesByCity', getPropertiesByCity);

/**
 * @swagger
 * /api/properties/getPropertyById:
 *   get:
 *     summary: Get property details by propertyId
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: propertyId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Property details
 */
router.get('/getPropertyById', getPropertyById);

/**
 * @swagger
 * /api/properties/getOwnerProperties:
 *   get:
 *     summary: Get properties listed by an owner
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: ownerId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of owner's properties
 */
router.get('/getOwnerProperties', getOwnerProperties);

/**
 * @swagger
 * /api/properties/getPropertyByGender:
 *   get:
 *     summary: Get properties filtered by gender
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: gender
 *         required: true
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE, ANY]
 *       - in: query
 *         name: city
 *         required: false
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Filtered properties by gender
 */
router.get('/getPropertyByGender', getPropertyByGender);

/**
 * @swagger
 * /api/properties/getPropertyByRent:
 *   get:
 *     summary: Get properties filtered by rent range
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: minRent
 *         required: false
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxRent
 *         required: false
 *         schema:
 *           type: number
 *       - in: query
 *         name: city
 *         required: false
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Filtered properties by rent
 */
router.get('/getPropertyByRent', getPropertyByRent);

/**
 * @swagger
 * /api/properties/upload-images:
 *   post:
 *     summary: Upload property images to Cloudinary
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Images uploaded successfully
 */
router.post('/upload-images', authMiddleware, upload.array('images', 10), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No images provided'
    });
  }

  const files = req.files.map((file) => ({
    publicId: file.filename,
    url: file.path
  }));

  return res.status(200).json({
    success: true,
    count: files.length,
    files
  });
});


/**
 * @swagger
 * /api/properties/search:
 *   get:
 *     summary: Smart search & combined filter with pagination
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         example: "i'm needs 2bhk aprament under 12k with ac and car parking in chennai velachery and im also with women gender and ready sharing"
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *       - in: query
 *         name: location
 *         schema:
 *           type: string
 *       - in: query
 *         name: minRent
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxRent
 *         schema:
 *           type: number
 *       - in: query
 *         name: gender
 *         schema:
 *           type: string
 *           enum: [MALE, FEMALE, ANY]
 *       - in: query
 *         name: occupancy
 *         schema:
 *           type: string
 *           enum: [SINGLE, SHARED, VACANT, OCCUPIED]
 *       - in: query
 *         name: lookingFor
 *         schema:
 *           type: string
 *       - in: query
 *         name: propertyType
 *         schema:
 *           type: string
 *       - in: query
 *         name: propertyLayout
 *         schema:
 *           type: string
 *       - in: query
 *         name: furnishing
 *         schema:
 *           type: string
 *       - in: query
 *         name: description
 *         schema:
 *           type: string
 *       - in: query
 *         name: amenities
 *         schema:
 *           type: string
 *       - in: query
 *         name: highlights
 *         schema:
 *           type: string
 *       - in: query
 *         name: preference
 *         schema:
 *           type: string
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [newest, rent_asc, rent_desc, views]
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *           default: 10
 *     responses:
 *       200:
 *         description: Paginated matching properties and appliedFilters
 */
router.get('/search', searchProperties);

module.exports = router;