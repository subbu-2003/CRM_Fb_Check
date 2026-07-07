import React, { useEffect, useState } from 'react';
import { Button, Typography, Space } from 'antd';
import { HomeOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';

const { Title, Paragraph } = Typography;

const NotFoundPage = () => {
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    setFloating(true);
  }, []);

  const handleGoHome = () => {
    window.location.href = '/';
  };

  const handleGoBack = () => {
    window.history.back();
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div style={styles.container}>
      {/* Animated clouds background */}
      <div style={styles.cloudsContainer}>
        {[...Array(8)].map((_, i) => (
          <div
            key={i}
            style={{
              ...styles.cloud,
              width: `${Math.random() * 150 + 80}px`,
              height: `${Math.random() * 60 + 40}px`,
              top: `${Math.random() * 100}%`,
              left: `${-20 - Math.random() * 20}%`,
              animationDuration: `${20 + Math.random() * 30}s`,
              animationDelay: `${Math.random() * 10}s`,
            }}
          />
        ))}
      </div>

      {/* Main content - centered */}
      <div style={styles.content}>
        <div style={styles.errorSection}>
          <div style={styles.errorCode}>
            <span style={styles.number404}>4</span>
            <span style={styles.number404Middle}>0</span>
            <span style={styles.number404}>4</span>
          </div>

          <Title level={1} style={styles.title}>
            Oops! You're Floating Away
          </Title>

          <Paragraph style={styles.subtitle}>
            Looks like this page drifted off into the clouds.
          </Paragraph>

          <Paragraph style={styles.description}>
            The page you're looking for seems to have floated away.
            Don't worry, we'll help you find your way back home!
          </Paragraph>

          <Space size="middle" style={styles.buttonGroup}>
            <Button
              type="primary"
              size="large"
              icon={<HomeOutlined />}
              onClick={handleGoHome}
              style={styles.primaryButton}
            >
              Go Home
            </Button>
            <Button
              size="large"
              icon={<ReloadOutlined />}
              onClick={handleGoBack}
              style={styles.secondaryButton}
            >
              Go Back
            </Button>
            <Button
              size="large"
              icon={<SearchOutlined />}
              onClick={handleRefresh}
              style={styles.secondaryButton}
            >
              Refresh
            </Button>
          </Space>

          {/* Decorative elements */}
          <div style={styles.decorativeElements}>
            <div style={{ ...styles.star, top: '20px', left: '10%' }}>✨</div>
            <div style={{ ...styles.star, top: '60px', right: '15%' }}>⭐</div>
            <div style={{ ...styles.star, top: '100px', right: '25%' }}>✨</div>
          </div>
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Quicksand:wght@400;500;600;700&display=swap');

        * {
          font-family: 'Quicksand', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
        }

        @keyframes floatCloud {
          0% { transform: translateX(0); }
          100% { transform: translateX(calc(100vw + 200px)); }
        }

        @keyframes bounce404 {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-10px) scale(1.05); }
        }

        @keyframes twinkle {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.3); }
        }

        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .ant-btn-primary {
          background: linear-gradient(135deg, #3a7bd5 0%, #11498d 100%) !important;
          border: none !important;
          box-shadow: 0 8px 24px rgba(17, 73, 141, 0.5) !important;
          transition: all 0.3s ease !important;
        }

        .ant-btn-primary:hover {
          transform: translateY(-3px) !important;
          box-shadow: 0 12px 32px rgba(58, 123, 213, 0.6) !important;
        }

        .ant-btn {
          border-radius: 24px !important;
          font-weight: 600 !important;
          height: 48px !important;
          padding: 0 32px !important;
          font-size: 16px !important;
        }
      `}</style>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(90deg, #0b1d3a 0%, #11498d 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    padding: '20px',
  },
  cloudsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    zIndex: 0,
  },
  cloud: {
    position: 'absolute',
    background: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '100px',
    opacity: 0.5,
    animation: 'floatCloud linear infinite',
  },
  content: {
    position: 'relative',
    zIndex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '600px',
    width: '100%',
  },
  errorSection: {
    width: '100%',
    textAlign: 'center',
    position: 'relative',
    animation: 'slideUp 0.8s ease-out',
  },
  errorCode: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '20px',
    marginBottom: '24px',
  },
  number404: {
    fontSize: '120px',
    fontWeight: 700,
    background: 'linear-gradient(135deg, #7eb3f7 0%, #3a7bd5 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    fontFamily: "'Fredoka', sans-serif",
    lineHeight: 1,
    animation: 'bounce404 2s ease-in-out infinite',
    textShadow: '0 10px 30px rgba(58, 123, 213, 0.3)',
  },
  number404Middle: {
    fontSize: '120px',
    fontWeight: 700,
    background: 'linear-gradient(135deg, #FFD966 0%, #FFB84D 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    fontFamily: "'Fredoka', sans-serif",
    lineHeight: 1,
    animation: 'bounce404 2s ease-in-out infinite 0.2s',
    textShadow: '0 10px 30px rgba(255, 217, 102, 0.3)',
  },
  title: {
    fontSize: '48px !important',
    fontWeight: '700 !important',
    color: '#e8f0fe',
    marginBottom: '16px !important',
    fontFamily: "'Fredoka', sans-serif !important",
    lineHeight: '1.2 !important',
  },
  subtitle: {
    fontSize: '20px',
    color: '#a0c4ff',
    marginBottom: '12px',
    fontWeight: 500,
  },
  description: {
    fontSize: '16px',
    color: '#7eb3f7',
    marginBottom: '40px',
    lineHeight: '1.6',
  },
  buttonGroup: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  primaryButton: {
    background: 'linear-gradient(135deg, #3a7bd5 0%, #11498d 100%)',
    border: 'none',
    boxShadow: '0 8px 24px rgba(17, 73, 141, 0.5)',
    fontWeight: 600,
    color: '#fff',
  },
  secondaryButton: {
    background: 'rgba(255, 255, 255, 0.08)',
    border: '2px solid rgba(126, 179, 247, 0.4)',
    color: '#a0c4ff',
    fontWeight: 600,
    transition: 'all 0.3s ease',
  },
  decorativeElements: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  star: {
    position: 'absolute',
    fontSize: '24px',
    animation: 'twinkle 3s ease-in-out infinite',
    opacity: 0.7,
  },
};

export default NotFoundPage;