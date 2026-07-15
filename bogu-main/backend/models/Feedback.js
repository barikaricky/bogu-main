import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema({
  // Patient reference (optional - can be anonymous)
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
  report: { type: mongoose.Schema.Types.ObjectId, ref: 'Report' },
  patientName: { type: String },
  patientEmail: { type: String },
  patientPhone: { type: String },
  
  // Feedback details
  type: {
    type: String,
    enum: ['compliment', 'complaint', 'suggestion', 'general'],
    default: 'general'
  },
  department: {
    type: String,
    enum: ['laboratory', 'ultrasound', 'pharmacy', 'reception', 'general'],
    default: 'general'
  },
  
  // Ratings (1-5)
  serviceRating: { type: Number, min: 1, max: 5 },
  staffRating: { type: Number, min: 1, max: 5 },
  facilityRating: { type: Number, min: 1, max: 5 },
  overallRating: { type: Number, min: 1, max: 5 },
  
  // Content
  subject: { type: String, required: true },
  message: { type: String, required: true },
  
  // Response
  response: { type: String },
  respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  respondedAt: { type: Date },
  
  // Status
  status: {
    type: String,
    enum: ['new', 'reviewed', 'responded', 'resolved', 'archived'],
    default: 'new'
  },
  
  // Visibility
  isPublic: { type: Boolean, default: false }, // Show on website
}, { timestamps: true });

const Feedback = mongoose.model('Feedback', feedbackSchema);
export default Feedback;
