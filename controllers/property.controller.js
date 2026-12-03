const Property = require('../models/Property');
const User = require('../models/User');
const { parseSearchQuery, buildFuzzyKeywordRegex } = require('../utils/propertySearchParser');


/**
 * Helper: Format Mongoose document back into Angular Property interface shape
 */
const formatPropertyForFrontend = (doc) => {
    if (!doc) return null;
    const obj = doc.toObject ? doc.toObject() : doc;
    const owner = obj.ownerId && typeof obj.ownerId === 'object' ? obj.ownerId : null;

    return {
        ...obj,
        ownerId: owner?.profileId || owner?.userId || String(obj.ownerId),
        ownerName: owner?.fullName || obj.ownerName,
        ownerProfileImage: owner?.profileImage?.url || obj.ownerProfileImage,
        ownerMobileNumber: owner?.mobile || obj.ownerMobileNumber,
        ownerEmail: owner?.email || obj.ownerEmail,
        ownerGender: owner?.gender || obj.ownerGender,
        ownerVerified: owner?.isVerified ?? obj.ownerVerified ?? false,
        ownerSince: owner?.createdAt || obj.ownerSince,
        city: obj.city || obj.address?.city,
        location: obj.address?.locality || obj.location,
        preferredGender: obj.preferredTenant,
        propertyLayout: obj.configuration,
        photos: obj.images || [],
        createdDate: obj.createdAt,
        updatedDate: obj.updatedAt,
        postedDate: obj.createdAt,
        interestedUsersCount: obj.applicants || 0,
        isActive: obj.status === 'ACTIVE'
    };
};

/**
 * Helper: Convert comma-separated query strings or arrays into clean string[]
 */
const toArray = (val) => {
    if (!val) return [];
    return Array.isArray(val)
        ? val.map((v) => String(v).trim()).filter(Boolean)
        : String(val).split(',').map((v) => v.trim()).filter(Boolean);
};

/**
 * 1. Add Property
 */
exports.addProperty = async (req, res) => {
    try {
        const data = req.body;

        // Resolve owner ObjectId from custom profileId / userId / mobile
        const owner = await User.findOne({
            $or: [
                { profileId: data.ownerId },
                { userId: data.ownerId },
                ...(data.ownerMobileNumber ? [{ mobile: data.ownerMobileNumber }] : [])
            ]
        });

        if (!owner) {
            return res.status(404).json({
                success: false,
                message: 'Owner user not found'
            });
        }

        const generatedTitle =
            data.title ||
            `${data.propertyLayout || ''} ${data.propertyType || 'Property'} in ${data.location || data.city || ''}`.trim();

        const newProperty = new Property({
            propertyId: data.propertyId || `GMFPROP${Date.now()}`,
            ownerId: owner._id,
            title: generatedTitle,
            description: data.description,
            lookingFor: data.lookingFor,
            propertyType: data.propertyType?.toUpperCase().replace(/\s+/g, '_'),
            configuration: data.propertyLayout?.toUpperCase(),
            furnishing: data.furnishing?.toUpperCase().replace(/\s+/g, '_'),
            occupancy: data.occupancy?.toUpperCase() || 'VACANT',
            preferredTenant: (data.preferredGender || data.preferredTenant || 'ANY').toUpperCase(),
            rent: data.rent,
            city: data.city,
            securityDeposit: data.securityDeposit,
            maintenanceCost: data.maintenanceCost,
            availableFrom: data.availableFrom,
            amenities: data.amenities || [],
            preference: data.preference || [],
            highlights: data.highlights || [],
            address: {
                ...(data.address || {}),
                city: data.city || data.address?.city,
                locality: data.location || data.address?.locality
            },
            images: (data.photos || data.images || []).map((photo) =>
                typeof photo === 'string'
                    ? { url: photo }
                    : { publicId: photo.publicId, url: photo.url }
            ),
            status: data.isActive === false ? 'INACTIVE' : 'ACTIVE'
        });

        await newProperty.save();
        await newProperty.populate('ownerId', '-__v');

        return res.status(201).json({
            success: true,
            message: 'Property added successfully',
            data: formatPropertyForFrontend(newProperty)
        });
    } catch (error) {
        console.error('Add Property Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Unable to add property'
        });
    }
};

/**
 * 2. Update Property (supports query ?propertyId=..., param, or body.propertyId)
 */
exports.updateProperty = async (req, res) => {
    try {
        const propertyId = req.body.propertyId || req.params.propertyId || req.query.propertyId;

        if (!propertyId) {
            return res.status(400).json({
                success: false,
                message: 'propertyId is required'
            });
        }

        const data = { ...req.body };
        delete data._id;
        delete data.propertyId;
        delete data.ownerId;

        const updateFields = {};

        if (data.title !== undefined) updateFields.title = data.title;
        if (data.description !== undefined) updateFields.description = data.description;
        if (data.lookingFor !== undefined) updateFields.lookingFor = data.lookingFor;
        if (data.propertyType !== undefined) {
            updateFields.propertyType = data.propertyType.toUpperCase().replace(/\s+/g, '_');
        }
        if (data.propertyLayout !== undefined) {
            updateFields.configuration = data.propertyLayout.toUpperCase();
        }
        if (data.furnishing !== undefined) {
            updateFields.furnishing = data.furnishing.toUpperCase().replace(/\s+/g, '_');
        }
        if (data.occupancy !== undefined) updateFields.occupancy = data.occupancy.toUpperCase();
        if (data.preferredGender !== undefined || data.preferredTenant !== undefined) {
            updateFields.preferredTenant = (data.preferredGender || data.preferredTenant).toUpperCase();
        }
        if (data.rent !== undefined) updateFields.rent = data.rent;
        if (data.securityDeposit !== undefined) updateFields.securityDeposit = data.securityDeposit;
        if (data.maintenanceCost !== undefined) updateFields.maintenanceCost = data.maintenanceCost;
        if (data.availableFrom !== undefined) updateFields.availableFrom = data.availableFrom;
        if (data.amenities !== undefined) updateFields.amenities = data.amenities;
        if (data.preference !== undefined) updateFields.preference = data.preference;
        if (data.highlights !== undefined) updateFields.highlights = data.highlights;
        if (data.city !== undefined) updateFields['address.city'] = data.city;
        if (data.location !== undefined) updateFields['address.locality'] = data.location;
        if (data.photos !== undefined || data.images !== undefined) {
            updateFields.images = (data.photos || data.images).map((photo) =>
                typeof photo === 'string'
                    ? { url: photo }
                    : { publicId: photo.publicId, url: photo.url }
            );
        }
        if (data.isActive !== undefined) {
            updateFields.status = data.isActive ? 'ACTIVE' : 'INACTIVE';
        } else if (data.status !== undefined) {
            updateFields.status = data.status.toUpperCase();
        }

        const updatedProperty = await Property.findOneAndUpdate(
            { propertyId },
            { $set: updateFields },
            { returnDocument: 'after', runValidators: true }
        ).populate('ownerId', '-__v');

        if (!updatedProperty) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Property updated successfully',
            data: formatPropertyForFrontend(updatedProperty)
        });
    } catch (error) {
        console.error('Update Property Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Unable to update property'
        });
    }
};

/**
 * 3. Get Properties By City
 * Query param: ?city=Chennai
 */
exports.getPropertiesByCity = async (req, res) => {
  try {
    const rawCity = (req.params.city || req.query.city || '').trim();

    if (!rawCity) {
      return res.status(400).json({
        success: false,
        message: 'city is required'
      });
    }

    // Escape special regex characters so any dynamic city string works safely
    const escapedCity = rawCity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Case-insensitive (`i`) matches: lowercase, UPPERCASE, Title Case, or mixed case
    const cityRegex = new RegExp(`^\\s*${escapedCity}\\s*$`, 'i');

    const properties = await Property.find({
      city: { $regex: cityRegex },
      status: { $regex: /^active$/i }
    })
      .populate('ownerId', '-__v')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: properties.length,
      data: properties.map(formatPropertyForFrontend)
    });
  } catch (error) {
    console.error('Get Properties By City Error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Unable to fetch properties by city'
    });
  }
};

/**
 * 4. Get Property By ID
 * Query param: ?propertyId=GMFPROP...
 */
exports.getPropertyById = async (req, res) => {
    try {
        const propertyId = req.params.propertyId || req.query.propertyId;

        if (!propertyId) {
            return res.status(400).json({
                success: false,
                message: 'propertyId is required'
            });
        }

        const property = await Property.findOneAndUpdate(
            { propertyId },
            { $inc: { views: 1 } },
            { returnDocument: 'after' }
        ).populate('ownerId', '-__v');

        if (!property) {
            return res.status(404).json({
                success: false,
                message: 'Property not found'
            });
        }

        return res.status(200).json({
            success: true,
            data: formatPropertyForFrontend(property)
        });
    } catch (error) {
        console.error('Get Property By ID Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch property'
        });
    }
};

/**
 * 5. Get Owner Properties
 * Query param: ?ownerId=GMFUSR...
 */
exports.getOwnerProperties = async (req, res) => {
    try {
        const ownerKey = req.params.ownerId || req.query.ownerId;

        if (!ownerKey) {
            return res.status(400).json({
                success: false,
                message: 'ownerId is required'
            });
        }

        const owner = await User.findOne({
            $or: [{ profileId: ownerKey }, { userId: ownerKey }]
        });

        if (!owner) {
            return res.status(404).json({
                success: false,
                message: 'Owner not found'
            });
        }

        const properties = await Property.find({
            ownerId: owner._id,
            status: { $ne: 'DELETED' }
        })
            .populate('ownerId', '-__v')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: properties.length,
            data: properties.map(formatPropertyForFrontend)
        });
    } catch (error) {
        console.error('Get Owner Properties Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch owner properties'
        });
    }
};


/**
 * 6. Get Property By Gender (preferredTenant, with optional city filter)
 * Supports path param (/gender/:gender) or query param (?gender=MALE&city=Chennai)
 */
exports.getPropertyByGender = async (req, res) => {
    try {
        const gender = (req.params.gender || req.query.gender || '').trim().toUpperCase();
        const city = req.query.city;

        if (!gender) {
            return res.status(400).json({
                success: false,
                message: 'gender is required (e.g., MALE, FEMALE, ANY)'
            });
        }

        const filter = {
            status: 'ACTIVE',
            // Matches exact gender preference as well as listings open to ANY
            preferredTenant: gender === 'ANY' ? 'ANY' : { $in: [gender, 'ANY'] }
        };

        if (city) {
            filter['address.city'] = { $regex: new RegExp(`^${city.trim()}$`, 'i') };
        }

        const properties = await Property.find(filter)
            .populate('ownerId', '-__v')
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: properties.length,
            data: properties
        });
    } catch (error) {
        console.error('Get Property By Gender Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch properties by gender'
        });
    }
};

/**
 * 7. Get Property By Rent Range
 * Supports query params: ?minRent=5000&maxRent=20000&city=Chennai
 */
exports.getPropertyByRent = async (req, res) => {
    try {
        const minRent = req.query.minRent !== undefined ? Number(req.query.minRent) : 0;
        const maxRent = req.query.maxRent !== undefined ? Number(req.query.maxRent) : null;
        const city = req.query.city;

        if (isNaN(minRent) || (maxRent !== null && isNaN(maxRent))) {
            return res.status(400).json({
                success: false,
                message: 'minRent and maxRent must be valid numbers'
            });
        }

        const filter = {
            status: 'ACTIVE',
            rent: { $gte: minRent }
        };

        if (maxRent !== null && maxRent > 0) {
            filter.rent.$lte = maxRent;
        }

        if (city) {
            filter['address.city'] = { $regex: new RegExp(`^${city.trim()}$`, 'i') };
        }

        const properties = await Property.find(filter)
            .populate('ownerId', '-__v')
            .sort({ rent: 1 });

        return res.status(200).json({
            success: true,
            count: properties.length,
            data: properties
        });
    } catch (error) {
        console.error('Get Property By Rent Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Unable to fetch properties by rent'
        });
    }
};

/**
 * Smart Search & Combined Filter with Pagination
 * GET /api/properties/search
 */
exports.searchProperties = async (req, res) => {
    try {
        const {
            q,
            city,
            location,
            minRent,
            maxRent,
            gender,
            occupancy,
            lookingFor,
            propertyType,
            propertyLayout,
            furnishing,
            description,
            preference,
            highlights,
            amenities,
            page = 1,
            limit = 10,
            sortBy = 'newest'
        } = req.query;

        // 1. Parse natural-language text (`q`) with typo tolerance
        const parsed = q ? parseSearchQuery(q) : {};

        // 2. Merge explicit query params with parsed values (explicit params win)
        const finalCity = city || parsed.city;
        const finalLocation = location;
        const finalMinRent = minRent !== undefined && minRent !== '' ? Number(minRent) : parsed.minRent;
        const finalMaxRent = maxRent !== undefined && maxRent !== '' ? Number(maxRent) : parsed.maxRent;
        const finalGender = (gender || parsed.preferredTenant || '').toUpperCase();
        const finalOccupancy = (occupancy || parsed.occupancy || '').toUpperCase();
        const finalLookingFor = lookingFor || parsed.lookingFor;
        const finalPropertyType = (propertyType || parsed.propertyType || '')
            .toUpperCase()
            .replace(/\s+/g, '_');
        const finalLayout = (propertyLayout || parsed.configuration || '').toUpperCase();
        const finalFurnishing = (furnishing || parsed.furnishing || '')
            .toUpperCase()
            .replace(/\s+/g, '_');

        const finalAmenities = [...new Set([...toArray(amenities), ...(parsed.amenities || [])])];
        const finalPreference = [...new Set([...toArray(preference), ...(parsed.preference || [])])];
        const finalHighlights = toArray(highlights);

        // 3. Build MongoDB $and filter
        const andConditions = [{ status: 'ACTIVE' }];

        if (finalCity) {
            const escapedCity = finalCity.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            andConditions.push({
                city: { $regex: new RegExp(`^\\s*${escapedCity}\\s*$`, 'i') }
            });
        }


        if (finalLocation) {
            andConditions.push({
                'address.locality': { $regex: buildFuzzyKeywordRegex(finalLocation) }
            });
        }

        if (finalMinRent !== undefined && !isNaN(finalMinRent)) {
            andConditions.push({ rent: { $gte: finalMinRent } });
        }

        if (finalMaxRent !== undefined && !isNaN(finalMaxRent) && finalMaxRent > 0) {
            andConditions.push({ rent: { $lte: finalMaxRent } });
        }

        if (finalGender) {
            andConditions.push({
                preferredTenant: finalGender === 'ANY' ? 'ANY' : { $in: [finalGender, 'ANY'] }
            });
        }

        if (finalOccupancy) {
            andConditions.push({ occupancy: finalOccupancy });
        }

        if (finalLookingFor) {
            andConditions.push({
                lookingFor: { $regex: new RegExp(`^${finalLookingFor.trim()}$`, 'i') }
            });
        }

        if (finalPropertyType) {
            andConditions.push({ propertyType: finalPropertyType });
        }

        if (finalLayout) {
            andConditions.push({ configuration: finalLayout });
        }

        if (finalFurnishing) {
            andConditions.push({ furnishing: finalFurnishing });
        }

        if (description) {
            andConditions.push({
                description: { $regex: buildFuzzyKeywordRegex(description) }
            });
        }

        if (finalAmenities.length > 0) {
            andConditions.push({
                amenities: { $all: finalAmenities.map((item) => new RegExp(item, 'i')) }
            });
        }

        if (finalPreference.length > 0) {
            andConditions.push({
                preference: { $in: finalPreference.map((item) => new RegExp(item, 'i')) }
            });
        }

        if (finalHighlights.length > 0) {
            andConditions.push({
                highlights: { $in: finalHighlights.map((item) => new RegExp(item, 'i')) }
            });
        }

        // Match remaining free-text keywords (e.g., localities like "velacheri" / "madipakam")
        if (parsed.keywords && parsed.keywords.length > 0) {
            const keywordRegexes = parsed.keywords.map((kw) => buildFuzzyKeywordRegex(kw));
            andConditions.push({
                $or: [
                    { 'address.locality': { $in: keywordRegexes } },
                    { title: { $in: keywordRegexes } },
                    { description: { $in: keywordRegexes } },
                    { highlights: { $in: keywordRegexes } }
                ]
            });
        }

        const mongoFilter = { $and: andConditions };

        // 4. Sorting & Pagination
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
        const skip = (pageNum - 1) * limitNum;

        let sortOption = { createdAt: -1 };
        if (sortBy === 'rent_asc') sortOption = { rent: 1 };
        else if (sortBy === 'rent_desc') sortOption = { rent: -1 };
        else if (sortBy === 'views') sortOption = { views: -1 };

        const [properties, totalRecords] = await Promise.all([
            Property.find(mongoFilter)
                .populate('ownerId', '-__v')
                .sort(sortOption)
                .skip(skip)
                .limit(limitNum),
            Property.countDocuments(mongoFilter)
        ]);

        return res.status(200).json({
            success: true,
            appliedFilters: {
                city: finalCity || null,
                location: finalLocation || null,
                minRent: finalMinRent ?? null,
                maxRent: finalMaxRent ?? null,
                gender: finalGender || null,
                occupancy: finalOccupancy || null,
                lookingFor: finalLookingFor || null,
                propertyType: finalPropertyType || null,
                propertyLayout: finalLayout || null,
                furnishing: finalFurnishing || null,
                amenities: finalAmenities,
                preference: finalPreference,
                highlights: finalHighlights,
                keywords: parsed.keywords || []
            },
            pagination: {
                currentPage: pageNum,
                limit: limitNum,
                totalRecords,
                totalPages: Math.ceil(totalRecords / limitNum),
                hasNextPage: pageNum * limitNum < totalRecords,
                hasPrevPage: pageNum > 1
            },
            data: properties.map(formatPropertyForFrontend)
        });
    } catch (error) {
        console.error('Search Properties Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Unable to search properties'
        });
    }
};
