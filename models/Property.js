const mongoose = require('mongoose');

const PropertySchema = new mongoose.Schema(
  {
    propertyId: {
      type: String,
      required: true,
      unique: true
    },

    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    title: {
      type: String,
      required: true
    },

    city: {
      type: String,
      required: true,
      trim: true
    },

    description: String,

    lookingFor: String,

    propertyType: {
      type: String,
      uppercase: true,
      enum: ['FLAT', 'APARTMENT', 'INDEPENDENT_HOUSE', 'VILLA', 'PG']
    },

    configuration: {
      type: String,
      uppercase: true,
      enum: ['1RK', '1BHK', '2BHK', '3BHK', '4BHK']
    },

    furnishing: {
      type: String,
      uppercase: true,
      enum: ['FULLY_FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED']
    },

    occupancy: {
      type: String,
      uppercase: true,
      enum: ['VACANT', 'OCCUPIED', 'SINGLE', 'DOUBLE', 'SHARED'],
      default: 'VACANT'
    },

    preferredTenant: {
      type: String,
      uppercase: true,
      enum: ['ANY', 'BACHELOR', 'FAMILY', 'MALE', 'FEMALE'],
      default: 'ANY'
    },

    rent: {
      type: Number,
      required: true
    },

    securityDeposit: Number,

    maintenanceCost: Number,

    availableFrom: Date,

    amenities: [String],

    preference: [String],

    highlights: [String],

    address: {
      state: String,
      locality: String,
      pincode: String,
      addressLine: String
    },

    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        default: [0, 0]
      }
    },

    images: [
      {
        publicId: String,
        url: String
      }
    ],

    status: {
      type: String,
      uppercase: true,
      enum: ['DRAFT', 'ACTIVE', 'INACTIVE', 'RENTED', 'DELETED'],
      default: 'ACTIVE'
    },

    views: {
      type: Number,
      default: 0
    },

    applicants: {
      type: Number,
      default: 0
    },

    favorites: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

PropertySchema.index({ ownerId: 1 });
PropertySchema.index({ city: 1 });
PropertySchema.index({ rent: 1 });
PropertySchema.index({ status: 1 });
PropertySchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Property', PropertySchema);
