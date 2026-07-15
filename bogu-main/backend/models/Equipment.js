import mongoose from 'mongoose';

const maintenanceEntrySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: { type: String, enum: ['preventive', 'corrective', 'calibration', 'inspection'], required: true },
  description: { type: String, required: true },
  performedBy: { type: String }, // external technician name or staff
  cost: { type: Number, default: 0 },
  notes: { type: String },
}, { _id: true, timestamps: false });

const equipmentSchema = new mongoose.Schema({
  equipmentId: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['analyzer', 'centrifuge', 'microscope', 'ultrasound', 'incubator', 'refrigerator', 'autoclave', 'other'],
    required: true,
  },
  manufacturer: { type: String, trim: true },
  model: { type: String, trim: true },
  serialNumber: { type: String, trim: true },
  department: {
    type: String,
    enum: ['laboratory', 'ultrasound', 'pharmacy', 'reception', 'administration'],
    required: true,
  },
  purchaseDate: { type: Date },
  warrantyExpiry: { type: Date },
  lastMaintenanceDate: { type: Date },
  nextMaintenanceDate: { type: Date },
  maintenanceInterval: { type: Number, default: 90 }, // days between maintenance
  maintenanceHistory: [maintenanceEntrySchema],
  status: {
    type: String,
    enum: ['operational', 'maintenance', 'out_of_service', 'decommissioned'],
    default: 'operational',
  },
  location: { type: String }, // room / area
  notes: { type: String },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
}, { timestamps: true });

// Auto-generate equipmentId
equipmentSchema.pre('save', async function (next) {
  if (!this.equipmentId) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('Equipment').countDocuments();
    this.equipmentId = `EQ-${year}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

const Equipment = mongoose.model('Equipment', equipmentSchema);
export default Equipment;
