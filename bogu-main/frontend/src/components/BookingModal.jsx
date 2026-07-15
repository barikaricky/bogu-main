import { useState } from 'react';
import './BookingModal.css';

const BookingModal = ({ isOpen, onClose, serviceType = 'General' }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    serviceType: serviceType,
    preferredDate: '',
    preferredTime: '',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Mock API call - simulate sending email
    setTimeout(() => {
      console.log('Booking submitted:', formData);
      
      // Mock email notification
      const emailContent = {
        to: formData.email,
        subject: 'Appointment Confirmation - BOGU Medical Diagnostic Center',
        body: `
          Dear ${formData.fullName},
          
          Thank you for scheduling an appointment at BOGU Medical Diagnostic Center.
          
          Appointment Details:
          - Service: ${formData.serviceType}
          - Date: ${formData.preferredDate}
          - Time: ${formData.preferredTime}
          - Phone: ${formData.phone}
          
          Our patient services team will contact you to finalize your appointment.
          
          For urgent clinical enquiries, please call us at +234 916 997 0038.
          
          Best regards,
          BOGU Medical Diagnostic Center
        `
      };

      console.log('Mock Email Sent:', emailContent);
      
      setIsSubmitting(false);
      setSubmitSuccess(true);

      // Reset form and close modal after 3 seconds
      setTimeout(() => {
        setSubmitSuccess(false);
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          serviceType: serviceType,
          preferredDate: '',
          preferredTime: '',
          message: ''
        });
        onClose();
      }, 3000);
    }, 1500);
  };

  if (!isOpen) return null;

  return (
    <div className="booking-modal-overlay" onClick={onClose}>
      <div className="booking-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close booking form">×</button>
        
        {!submitSuccess ? (
          <>
            <div className="modal-header">
              <h2>Schedule a Diagnostic Appointment</h2>
              <p>Provide your details below and our clinical team will confirm your appointment</p>
            </div>

            <form onSubmit={handleSubmit} className="booking-form">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Phone Number *</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                    placeholder="+234 XXX XXX XXXX"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email Address *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="your.email@example.com"
                />
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Service Type *</label>
                <select
                  id="serviceType"
                  name="serviceType"
                  value={formData.serviceType}
                  onChange={handleChange}
                  required
                >
                  <option value="Laboratory Tests">Laboratory Tests</option>
                  <option value="Ultrasound Scan">Ultrasound Scan</option>
                  <option value="Obstetric Ultrasound">Obstetric Ultrasound</option>
                  <option value="Pelvic Ultrasound">Pelvic Ultrasound</option>
                  <option value="Abdominal Ultrasound">Abdominal Ultrasound</option>
                  <option value="Follicular Tracking">Follicular Tracking</option>
                  <option value="Diagnostics Services">Pharmaceutical Services</option>
                  <option value="General Consultation">General Clinical Consultation</option>
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="preferredDate">Preferred Date *</label>
                  <input
                    type="date"
                    id="preferredDate"
                    name="preferredDate"
                    value={formData.preferredDate}
                    onChange={handleChange}
                    required
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="preferredTime">Preferred Time *</label>
                  <select
                    id="preferredTime"
                    name="preferredTime"
                    value={formData.preferredTime}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select time</option>
                    <option value="08:00 AM">08:00 AM</option>
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="01:00 PM">01:00 PM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="03:00 PM">03:00 PM</option>
                    <option value="04:00 PM">04:00 PM</option>
                    <option value="05:00 PM">05:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="message">Clinical Notes or Special Requirements (Optional)</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Relevant medical history, referral details, or special requirements"
                ></textarea>
              </div>

              <button 
                type="submit" 
                className="btn-submit-booking"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner"></span>
                    Submitting...
                  </>
                ) : (
                  'Confirm Appointment'
                )}
              </button>
            </form>
          </>
        ) : (
          <div className="success-message">
            <div className="success-icon">✓</div>
            <h3>Appointment Confirmed</h3>
            <p>Your appointment at BOGU Medical Diagnostic Center has been scheduled.</p>
            <p className="success-detail">
              An appointment confirmation has been sent to <strong>{formData.email}</strong>
            </p>
            <p className="success-detail">
              Our patient services team will contact you at <strong>{formData.phone}</strong> to finalize scheduling.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingModal;
