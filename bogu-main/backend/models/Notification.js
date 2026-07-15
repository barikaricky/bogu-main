import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      'new_lab_test',      // receptionist/pharmacist created a test → notify lab techs
      'new_scan',          // receptionist/pharmacist created a scan → notify sonographers
      'lab_result_ready',  // lab tech completed a test → notify receptionist/pharmacist
      'scan_result_ready', // sonographer completed a scan → notify receptionist/pharmacist
    ],
    required: true
  },
  title: { type: String, required: true },
  message: { type: String, required: true },

  // The LabTest or ScanRecord this notification is about
  relatedId: { type: mongoose.Schema.Types.ObjectId, required: true },
  relatedModel: { type: String, enum: ['LabTest', 'ScanRecord'], required: true },

  // Which roles should receive this notification
  forRoles: [{ type: String, enum: ['admin', 'lab_technician', 'sonographer', 'receptionist', 'pharmacist'] }],

  // Staff who have already read it (so we can compute unread per user)
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Staff' }],

  // Who triggered the notification
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
