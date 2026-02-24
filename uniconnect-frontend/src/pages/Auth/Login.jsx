import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';

// Import your background image (adjust the path based on where you place it)
import loginBackground from '../../assets/bg.jpg'; // or './login-bg.jpg' if in same folder

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validate inputs
      if (!formData.email || !formData.password) {
        throw new Error('Please fill in all fields');
      }

      const response = await login(formData); 
            
      // Check user type and navigate accordingly
      if (response.user.userType === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
      
    } catch (err) {
      console.error('Login error:', err);
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0a1929',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      backgroundImage: `url(${loginBackground})`, // Background for entire page
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    }}>
      <div style={{
        maxWidth: '28rem',
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.95)', // Semi-transparent white
        borderRadius: '1rem',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)',
        overflow: 'hidden',
        backdropFilter: 'blur(10px)' // Optional: Adds a blur effect to the background behind the card
      }}>
        {/* OR if you want the image ONLY behind the form card, not the entire page: */}
        <div style={{
          maxWidth: '28rem',
          width: '100%',
          backgroundImage: `url(${loginBackground})`, // Background for just the card
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          borderRadius: '1rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)',
          overflow: 'hidden'
        }}>
          <div style={{
            backgroundColor: 'rgba(16, 42, 67, 0.85)', // Semi-transparent overlay
            padding: '1.5rem 2rem'
          }}>
            <h2 style={{
              fontSize: '1.875rem',
              fontWeight: '700',
              color: 'white',
              textAlign: 'center'
            }}>UniConnect SA</h2>
            <p style={{
              color: '#9fb3c8',
              textAlign: 'center',
              marginTop: '0.5rem'
            }}>Sign in to your account</p>
          </div>
          
          <div style={{ 
            padding: '2rem',
            backgroundColor: 'rgba(255, 255, 255, 0.9)' // Semi-transparent white for form area
          }}>
            {error && (
              <div style={{
                backgroundColor: '#fee2e2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                marginBottom: '1.5rem'
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                  placeholder="Enter your email"
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                  placeholder="Enter your password"
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    style={{
                      height: '1rem',
                      width: '1rem',
                      color: '#334e68'
                    }}
                  />
                  <label style={{ marginLeft: '0.5rem', fontSize: '0.875rem', color: '#243b53' }}>
                    Remember me
                  </label>
                </div>

                <Link
                  to="/forgot-password"
                  style={{
                    fontSize: '0.875rem',
                    color: '#334e68',
                    textDecoration: 'none'
                  }}
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  backgroundColor: '#334e68',
                  color: 'white',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  fontWeight: '500',
                  fontSize: '1rem',
                  border: 'none',
                  cursor: 'pointer',
                  opacity: loading ? 0.5 : 1
                }}
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
              <p style={{ color: '#486581' }}>
                Don't have an account?{' '}
                <Link
                  to="/register"
                  style={{
                    color: '#334e68',
                    fontWeight: '500',
                    textDecoration: 'none'
                  }}
                >
                  Create account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;