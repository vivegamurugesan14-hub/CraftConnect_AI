import mongoose from 'mongoose';

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    businessEmail: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    gstNumber: { type: String, trim: true, uppercase: true, default: '' },
    industry: { type: String, trim: true, default: '' },
    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'India' },
    },
    contactPerson: {
      name: { type: String, trim: true, default: '' },
      designation: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
      phone: { type: String, trim: true, default: '' },
    },
    ownerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    approvalSettings: {
      requireApprovalAboveThreshold: { type: Boolean, default: false },
      approvalThresholdAmount: { type: Number, default: 100000, min: 0 },
    },
    isDemoData: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Company', companySchema);
