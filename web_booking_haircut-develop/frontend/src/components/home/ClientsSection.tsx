export default function ClientsSection() {
  return (
    <section className="clients" style={{ padding: '10px 0', margin: '0 60px' }}>
      <div className="container" style={{ maxWidth: '100%' }}>
        <div className="row">
          <div className="col-md-12">
            <div className="owl-carousel owl-theme" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0' }}>
              <div className="clients-logo" style={{ flex: 1 }}>
                <a href="#0">
                  <img src="/customer/img/clients/2.png" alt="" style={{ width: '100%', height: '40px', objectFit: 'contain' }} />
                </a>
              </div>
              <div className="clients-logo" style={{ flex: 1 }}>
                <a href="#0">
                  <img src="/customer/img/clients/3.png" alt="" style={{ width: '100%', height: '40px', objectFit: 'contain' }} />
                </a>
              </div>
              <div className="clients-logo" style={{ flex: 1 }}>
                <a href="#0">
                  <img src="/customer/img/clients/4.png" alt="" style={{ width: '100%', height: '40px', objectFit: 'contain' }} />
                </a>
              </div>
              <div className="clients-logo" style={{ flex: 1 }}>
                <a href="#0">
                  <img src="/customer/img/clients/5.png" alt="" style={{ width: '100%', height: '40px', objectFit: 'contain' }} />
                </a>
              </div>
              <div className="clients-logo" style={{ flex: 1 }}>
                <a href="#0">
                  <img src="/customer/img/clients/6.png" alt="" style={{ width: '100%', height: '40px', objectFit: 'contain' }} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
