import './Services.css';

const Services = () => {
  return (
    <section id="contact" className="services-section" aria-labelledby="contact-heading">
      <div className="services-container">
        <address className="contact-info">
          <h3 id="contact-heading">SCHEDULE YOUR APPOINTMENT</h3>
          <div className="contact-details">
            <div className="contact-item" itemProp="telephone">
              <span className="icon" aria-hidden="true">📞</span>
              <a href="tel:+2349169970038" aria-label="Call BOGU Diagnostics at +234 916 997 0038">+2349169970038</a>
            </div>
            <div className="contact-item" itemProp="address">
              <span className="icon" aria-hidden="true">📍</span>
              <span>85 Aker road, Off Iwore, Port Harcourt, Rivers State</span>
            </div>
          </div>
          <p className="tagline">YOUR HEALTH, ACCURATELY DIAGNOSED</p>
        </address>
      </div>
    </section>
  );
};

export default Services;
