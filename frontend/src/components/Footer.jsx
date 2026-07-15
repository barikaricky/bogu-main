import logoOnly from '../../image/logo/logo_only.jpg';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-grid">
          {/* Company Info */}
          <div className="footer-column">
            <div className="footer-logo">
              <img src={logoOnly} alt="BOGU Diagnostics" className="footer-logo-img" />
              <h3 className="footer-logo-text">BOGU DIAGNOSTICS</h3>
            </div>
            <p className="footer-tagline">Medical Diagnostic Center</p>
            <p className="footer-description">
              Providing accredited diagnostic investigations, clinical ultrasonography, 
              and certified pharmaceutical services.
            </p>
            <div className="social-links">
              <a href="#" aria-label="Facebook">📘</a>
              <a href="#" aria-label="Twitter">🐦</a>
              <a href="#" aria-label="Instagram">📷</a>
              <a href="#" aria-label="WhatsApp">💬</a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-column">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="#home">Home</a></li>
              <li><a href="#about">About Us</a></li>
              <li><a href="#diagnostic">Diagnostic Services</a></li>
              <li><a href="#ultrasound">Ultrasound & Scans</a></li>
              <li><a href="#Diagnostics">Pharmaceutical Services</a></li>
              <li><a href="#contact">Contact Us</a></li>
            </ul>
          </div>

          {/* Services */}
          <div className="footer-column">
            <h4>Our Services</h4>
            <ul>
              <li><a href="#diagnostic">Laboratory Tests</a></li>
              <li><a href="#ultrasound">Ultrasound Scans</a></li>
              <li><a href="#ultrasound">Obstetric Scans</a></li>
              <li><a href="#diagnostic">Blood Tests</a></li>
              <li><a href="#Diagnostics">Pharmaceutical Services</a></li>
              <li><a href="#diagnostic">Health Screening</a></li>
            </ul>
          </div>

          {/* Contact Info */}
          <div className="footer-column">
            <h4>Contact Us</h4>
            <div className="contact-info">
              <div className="contact-item">
                <span className="icon">📍</span>
                <span>85 Aker road, Off Iwore,<br />Port Harcourt, Rivers State</span>
              </div>
              <div className="contact-item">
                <span className="icon">📞</span>
                <span>+234 916 997 0038</span>
              </div>
              <div className="contact-item">
                <span className="icon">✉️</span>
                <span>info@bogudiagnostics.com</span>
              </div>
              <div className="contact-item">
                <span className="icon">🕒</span>
                <span>Mon - Sat: 8:00 AM - 6:00 PM</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-content">
            <p>&copy; 2026 BOGU Diagnostics Medical Diagnostic Center. All rights reserved.</p>
            <div className="footer-links">
              <a href="#privacy">Privacy Policy</a>
              <span>|</span>
              <a href="#terms">Terms of Service</a>
              <span>|</span>
              <a href="#sitemap">Sitemap</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
