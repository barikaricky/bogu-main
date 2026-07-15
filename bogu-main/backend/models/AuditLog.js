import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  action: {
    type: String,
    enum: ['create', 'update', 'delete', 'login', 'logout', 'export', 'other'],
    required: true,
  },
  entity: { type: String, required: true }, // e.g. 'Patient', 'LabTest', 'Payment'
  entityId: { type: String },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  changes: {
    before: { type: mongoose.Schema.Types.Mixed },
    after: { type: mongoose.Schema.Types.Mixed },
  },
  description: { type: String },
  ipAddress: { type: String },
}, { timestamps: true });

// Index for efficient querying
auditLogSchema.index({ entity: 1, createdAt: -1 });
auditLogSchema.index({ performedBy: 1, createdAt: -1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
