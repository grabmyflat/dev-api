const User = require('../models/User');


/**
 * Get Profile
 * Matches by profileId (from query, params, body, or authenticated req.user)
 */
exports.getProfile = async (req, res) => {
  try {
    const profileId = req.query.profileId || req.params.profileId || req.body?.profileId;
    const mobile = req.query.mobile || req.query.mobile || req.params.mobile || req.body?.mobile || req.body?.mobile;

    const conditions = [];
    if (profileId) conditions.push({ profileId });
    if (mobile) conditions.push({ mobile });

    if (conditions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide profileId or mobile'
      });
    }

    const user = await User.findOne({ $or: conditions }).select('-__v');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get Profile Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch profile'
    });
  }
};


/**
 * Add Profile
 * Creates a new user profile if not found, or saves/updates it
 */
exports.addProfile = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      gender,
      occupation,
      company,
      city,
      lookingFor,
      mobileNumber,
      mobile,
      preference,
      profileId,
      profileImage,
      verified,
      isVerified
    } = req.body;

    const userId = req.user?.userId || req.body.userId;
    const userMobile = mobile || mobileNumber;
    const formattedGender = gender ? gender.toUpperCase() : undefined;
    const fullName = `${firstName || ''} ${lastName || ''}`.trim();

    // Handle profileImage whether sent as a string URL or an object
    const formattedProfileImage =
      typeof profileImage === 'string'
        ? { url: profileImage }
        : profileImage;

    let user = await User.findOne({
      $or: [{ userId }, ...(userMobile ? [{ mobile: userMobile }] : [])]
    });

    if (!user) {
      user = new User({
        userId,
        profileId: profileId || userId,
        firstName,
        lastName,
        fullName,
        ...(email && { email }),
        gender: formattedGender,
        occupation,
        company,
        city,
        lookingFor,
        mobile: userMobile,
        preference,
        profileImage: formattedProfileImage,
        isVerified: isVerified ?? verified ?? false
      });
    } else {
      user.userId = userId || user.userId;
      user.profileId = profileId || user.profileId || userId;
      user.firstName = firstName;
      user.lastName = lastName;
      user.fullName = fullName;
      if (email) user.email = email;
      if (formattedGender) user.gender = formattedGender;
      user.occupation = occupation;
      user.company = company;
      user.city = city;
      user.lookingFor = lookingFor;
      if (userMobile) user.mobile = userMobile;
      user.preference = preference;
      if (formattedProfileImage) user.profileImage = formattedProfileImage;
      if (isVerified !== undefined || verified !== undefined) {
        user.isVerified = isVerified ?? verified;
      }
    }

    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Profile created successfully',
      data: user
    });

  } catch (error) {
    console.error('Add Profile Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message || 'Unable to add profile'
    });
  }
};

/**
 * Update Profile
 * Partial profile update using profileId as the unique key
 */
exports.updateProfile = async (req, res) => {
  try {
    const profileId = req.body.profileId || req.params.profileId || req.query.profileId;

    if (!profileId) {
      return res.status(400).json({
        success: false,
        message: 'profileId is required to update profile'
      });
    }

    const updateData = { ...req.body };

    // Prevent overwriting unique keys accidentally
    delete updateData._id;
    delete updateData.profileId;

    // Normalize fullName if firstName or lastName is updated
    if (
      updateData.firstName !== undefined ||
      updateData.lastName !== undefined
    ) {
      updateData.fullName =
        `${updateData.firstName || ''} ${updateData.lastName || ''}`.trim();
    }

    // Map mobileNumber -> mobile to match UserSchema
    if (updateData.mobileNumber !== undefined) {
      updateData.mobile = updateData.mobileNumber;
      delete updateData.mobileNumber;
    }

    // Normalize gender
    if (updateData.gender) {
      updateData.gender = updateData.gender;
    }

    // Convert string profileImage URL to schema object format
    if (typeof updateData.profileImage === 'string') {
      updateData.profileImage = { url: updateData.profileImage };
    }

    // Map verified -> isVerified
    if (updateData.verified !== undefined) {
      updateData.isVerified = updateData.verified;
      delete updateData.verified;
    }

    // Avoid saving empty string for email
    if (updateData.email === '') {
      delete updateData.email;
    }

    const user = await User.findOneAndUpdate(
      { profileId },
      { $set: updateData },
      {
        returnDocument: 'after',
        runValidators: true
      }
    ).select('-__v');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });

  } catch (error) {
    console.error('Update Profile Error:', error);

    return res.status(500).json({
      success: false,
      message: error.message || 'Unable to update profile'
    });
  }
};

