import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { RiDiscussFill, RiVideoChatLine, RiGroupLine, RiShieldUserLine, RiArrowRightLine, RiUserVoiceLine, RiSunLine, RiMoonLine } from 'react-icons/ri';

const LandingPage = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div style={{
      backgroundColor: 'var(--bg-tertiary)',
      color: 'var(--text-normal)',
      fontFamily: "'Outfit', 'Inter', sans-serif",
      height: '100vh',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflowX: 'hidden'
    }}>
      {/* Inject custom CSS for advanced animations and styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes float {
          0% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(1deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
        @keyframes pulse-glow {
          0% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.05); }
          100% { opacity: 0.4; transform: scale(1); }
        }
        .hero-img-container {
          animation: float 6s ease-in-out infinite;
          transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hero-img-container:hover {
          transform: scale(1.03) translateY(-5px);
          box-shadow: 0 30px 60px rgba(88, 101, 242, 0.35);
        }
        .btn-glow {
          position: relative;
          overflow: hidden;
          transition: all 0.3s ease;
        }
        .btn-glow:hover {
          box-shadow: 0 0 25px rgba(88, 101, 242, 0.6);
          transform: translateY(-2px);
        }
        .btn-glow::after {
          content: '';
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: linear-gradient(45deg, transparent, rgba(255,255,255,0.1), transparent);
          transform: rotate(45deg);
          transition: all 0.5s ease;
          opacity: 0;
        }
        .btn-glow:hover::after {
          left: 120%;
          opacity: 1;
        }
        .feature-card {
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          border: 1px solid var(--glass-border) !important;
        }
        .feature-card:hover {
          transform: translateY(-8px);
          border-color: var(--brand) !important;
          box-shadow: 0 20px 40px rgba(88, 101, 242, 0.15);
          background: var(--bg-modifier-hover) !important;
        }
        .glow-blob {
          animation: pulse-glow 8s ease-in-out infinite;
        }
      `}} />

      {/* Background Glowing Blobs */}
      <div className="glow-blob" style={{
        position: 'absolute',
        top: '-10%',
        right: '-5%',
        width: '45vw',
        height: '45vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(88, 101, 242, 0.18) 0%, rgba(0, 0, 0, 0) 70%)',
        zIndex: 1,
        pointerEvents: 'none'
      }} />
      <div className="glow-blob" style={{
        position: 'absolute',
        bottom: '5%',
        left: '-10%',
        width: '40vw',
        height: '40vw',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
        zIndex: 1,
        pointerEvents: 'none',
        animationDelay: '2s'
      }} />

      {/* Header / Navigation */}
      <header style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '20px 24px',
        zIndex: 10,
        position: 'relative'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            backgroundColor: '#5865F2',
            width: '44px',
            height: '44px',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(88, 101, 242, 0.45)'
          }}>
            <RiDiscussFill size={28} color="#ffffff" />
          </div>
          <span style={{ fontSize: '24px', fontWeight: '900', color: 'var(--text-normal)', letterSpacing: '-0.8px' }}>
            ChatSphere
          </span>
        </div>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-normal)',
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              boxShadow: '0 4px 10px var(--shadow-color)',
              transition: 'all 0.2s ease',
              marginRight: '8px'
            }}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <RiSunLine size={20} /> : <RiMoonLine size={20} />}
          </button>
          <Link to="/login" className="btn btn-secondary" style={{
            padding: '10px 24px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            fontSize: '14px',
            fontWeight: '700',
            borderRadius: '10px'
          }}>
            Log In
          </Link>
          <Link to="/register" className="btn btn-primary btn-glow" style={{
            padding: '10px 24px',
            background: '#5865F2',
            fontSize: '14px',
            fontWeight: '700',
            borderRadius: '10px',
            boxShadow: '0 8px 20px rgba(88, 101, 242, 0.3)'
          }}>
            Get Started
          </Link>
        </div>
      </header>

      {/* Main Hero & Demo Section */}
      <main style={{
        width: '100%',
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '30px 24px 80px',
        zIndex: 5,
        display: 'flex',
        flexDirection: 'column',
        gap: '90px',
        flex: 1
      }}>

        {/* Split Hero Column */}
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))',
          gap: '50px',
          alignItems: 'center'
        }}>

          {/* Left Column: Content */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'rgba(88, 101, 242, 0.08)',
              border: '1px solid rgba(88, 101, 242, 0.2)',
              padding: '8px 18px',
              borderRadius: '30px',
              fontSize: '13px',
              fontWeight: '700',
              color: '#818cf8',
              marginBottom: '26px',
              backdropFilter: 'blur(10px)'
            }}>
              <span style={{ display: 'inline-block', width: '8px', height: '8px', backgroundColor: '#10b981', borderRadius: '50%', boxShadow: '0 0 10px #10b981' }} />
              <span>v2.2 Live: Interactive Web Reactions</span>
            </div>

            <h1 style={{
              fontSize: 'clamp(40px, 5.5vw, 62px)',
              fontWeight: '900',
              lineHeight: '1.1',
              color: 'var(--text-normal)',
              letterSpacing: '-2px',
              marginBottom: '22px'
            }}>
              Where discussions meet <br />
              <span style={{
                background: 'linear-gradient(135deg, #5865F2 0%, #a5b4fc 50%, #34d399 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>pure speed & fun</span>.
            </h1>

            <p style={{
              fontSize: '18px',
              color: 'var(--text-muted)',
              lineHeight: '1.6',
              marginBottom: '38px',
              maxWidth: '540px'
            }}>
              Unleash instant messages, fluid low-latency audio/video calls, and customizable team workspaces designed for elite productivity and social connection.
            </p>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '45px' }}>
              <Link to="/register" className="btn btn-primary btn-glow" style={{
                padding: '16px 38px',
                fontSize: '16px',
                fontWeight: '700',
                background: '#5865F2',
                boxShadow: '0 8px 30px rgba(88, 101, 242, 0.4)',
                borderRadius: '12px'
              }}>
                Start Chatting <RiArrowRightLine size={18} style={{ marginLeft: '6px' }} />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-glow" style={{
                padding: '16px 38px',
                fontSize: '16px',
                fontWeight: '700',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '12px'
              }}>
                Learn Features
              </Link>
            </div>

            {/* Micro Trust Stats */}
            <div style={{ display: 'flex', gap: '30px', borderTop: '1px solid var(--border-color)', paddingTop: '32px', width: '100%' }}>
              <div>
                <h4 style={{ fontSize: '26px', fontWeight: '900', color: 'var(--text-normal)', margin: '0 0 4px', letterSpacing: '-0.5px' }}>99.99%</h4>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Uptime SLA</p>
              </div>
              <div style={{ width: '1px', backgroundColor: 'var(--border-color)' }} />
              <div>
                <h4 style={{ fontSize: '26px', fontWeight: '900', color: 'var(--text-normal)', margin: '0 0 4px', letterSpacing: '-0.5px' }}>&lt; 30ms</h4>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Message Latency</p>
              </div>
              <div style={{ width: '1px', backgroundColor: 'var(--border-color)' }} />
              <div>
                <h4 style={{ fontSize: '26px', fontWeight: '900', color: 'var(--text-normal)', margin: '0 0 4px', letterSpacing: '-0.5px' }}>Verified</h4>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>Email Shield</p>
              </div>
            </div>
          </div>

          {/* Right Column: Redesigned Hero Illustration Framed Card */}
          <div style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            {/* Ambient behind-card neon glow */}
            <div style={{
              position: 'absolute',
              width: '90%',
              height: '90%',
              background: 'radial-gradient(circle, rgba(88, 101, 242, 0.25) 0%, rgba(52, 211, 153, 0.1) 70%)',
              filter: 'blur(70px)',
              borderRadius: '30px',
              zIndex: 0
            }} />

            {/* Framed Image Card */}
            <div className="hero-img-container" style={{
              width: '100%',
              maxWidth: '520px',
              borderRadius: '24px',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              background: 'rgba(22, 22, 26, 0.7)',
              backdropFilter: 'blur(16px)',
              boxShadow: '0 30px 60px rgba(0,0,0,0.6)',
              zIndex: 2,
              overflow: 'hidden',
              padding: '16px'
            }}>
              <div style={{
                position: 'relative',
                borderRadius: '16px',
                overflow: 'hidden',
                width: '100%',
                height: '350px',
                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8)'
              }}>
                <img
                  src="/hero_art.png"
                  alt="ChatSphere Web Network"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block'
                  }}
                />

                {/* Floating micro glass-pill over the image */}
                <div style={{
                  position: 'absolute',
                  bottom: '20px',
                  left: '20px',
                  background: 'rgba(10, 10, 12, 0.75)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  padding: '10px 18px',
                  borderRadius: '30px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.4)'
                }}>
                  <RiUserVoiceLine size={18} color="#10b981" />
                  <span style={{ fontSize: '12px', color: '#ffffff', fontWeight: '700', letterSpacing: '0.5px' }}>
                    12,482 Active Members
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: '40px'
        }}>
          <div style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
            <h2 style={{
              fontSize: '32px',
              fontWeight: '900',
              color: 'var(--text-normal)',
              marginBottom: '12px',
              letterSpacing: '-1px'
            }}>
              Engineered for Modern Collaboration
            </h2>
            <p style={{ fontSize: '16px', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
              Say goodbye to messy threads and delayed synchronization. ChatSphere offers a streamlined layout tailored for elite performance.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '28px'
          }}>
            {/* Card 1 */}
            <div className="glass-panel feature-card" style={{
              padding: '36px',
              borderRadius: '20px',
              background: 'var(--glass-bg)',
              cursor: 'default'
            }}>
              <div style={{
                backgroundColor: 'rgba(88, 101, 242, 0.1)',
                color: '#5865F2',
                width: '50px',
                height: '50px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
                boxShadow: '0 4px 15px rgba(88, 101, 242, 0.25)'
              }}>
                <RiVideoChatLine size={26} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-normal)', marginBottom: '12px', letterSpacing: '-0.3px' }}>
                Crystal P2P Calling
              </h3>
              <p style={{ fontSize: '14.5px', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
                Low-latency audio and video connections streamed directly browser-to-browser with minimal system overhead.
              </p>
            </div>

            {/* Card 2 */}
            <div className="glass-panel feature-card" style={{
              padding: '36px',
              borderRadius: '20px',
              background: 'var(--glass-bg)',
              cursor: 'default'
            }}>
              <div style={{
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                color: '#10b981',
                width: '50px',
                height: '50px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
                boxShadow: '0 4px 15px rgba(16, 185, 129, 0.2)'
              }}>
                <RiGroupLine size={26} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-normal)', marginBottom: '12px', letterSpacing: '-0.3px' }}>
                Flexible Workspaces
              </h3>
              <p style={{ fontSize: '14.5px', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
                Separate discussions into custom workspaces and channels to ensure neat project categorization.
              </p>
            </div>

            {/* Card 3 */}
            <div className="glass-panel feature-card" style={{
              padding: '36px',
              borderRadius: '20px',
              background: 'var(--glass-bg)',
              cursor: 'default'
            }}>
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                width: '50px',
                height: '50px',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
                boxShadow: '0 4px 15px rgba(239, 68, 68, 0.2)'
              }}>
                <RiShieldUserLine size={26} />
              </div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-normal)', marginBottom: '12px', letterSpacing: '-0.3px' }}>
                Secure OTP Shield
              </h3>
              <p style={{ fontSize: '14.5px', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
                Robust accounts protection using standard email-based 6-digit OTP codes and state-of-the-art password hashing.
              </p>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        padding: '32px 24px',
        textAlign: 'center',
        fontSize: '13px',
        color: '#949ba4',
        zIndex: 10,
        backgroundColor: '#07080a'
      }}>
        <div style={{
          width: '100%',
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <p style={{ margin: 0 }}>&copy; 2026 ChatSphere Inc. Built with passion for seamless communication.</p>
          <div style={{ display: 'flex', gap: '20px', fontSize: '13px' }}>
            <a href="#" style={{ color: '#5865F2', textDecoration: 'none', fontWeight: '600' }}>Privacy Policy</a>
            <a href="#" style={{ color: '#5865F2', textDecoration: 'none', fontWeight: '600' }}>Terms of Service</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
