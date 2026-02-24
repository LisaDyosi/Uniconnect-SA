import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';

// Import your background image
import loginBackground from '../../assets/bg.jpg'; // Adjust path based on your project structure

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    idNumber: '',
    contactInfo: '',
    dateOfBirth: '',
    gender: '',
    disabilityStatus: false,
    race: '',
    bursaryRequired: false,
    address: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (!/^\d+$/.test(formData.contactInfo)) {
      setError('Phone number must contain only numbers');
      setLoading(false);
      return;
    }

    if (!formData.name || !formData.email || !formData.idNumber || !formData.contactInfo) {
      setError('Please fill in all required fields');
      setLoading(false);
      return;
    }

    // Remove confirmPassword before sending to API
    const { confirmPassword, ...registerData } = formData;

    const result = await register(registerData);

    if (result.success) {
  navigate('/dashboard');
} else {
  const msg =
    typeof result.message === "string"
      ? result.message
      : Array.isArray(result.errors)
        ? result.errors.map(e => e.msg || e.message || JSON.stringify(e)).join(", ")
        : "Registration failed";

  setError(msg);
}


    setLoading(false);
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0a1929',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1rem',
      backgroundImage: `url(${loginBackground})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    }}>
      <div style={{
        maxWidth: '64rem',
        width: '100%',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '1rem',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)',
        overflow: 'hidden',
        backdropFilter: 'blur(10px)'
      }}>
        <div style={{
          backgroundColor: 'rgba(16, 42, 67, 0.85)',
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
          }}>Create your student account</p>
        </div>
        
        <div style={{ padding: '2rem' }}>
          {error && (
            <div style={{
              backgroundColor: 'rgba(254, 226, 226, 0.95)',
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
            {/* Personal Information Header */}
            <div style={{ gridColumn: '1 / -1' }}>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: '600',
                color: '#0a1929',
                marginBottom: '1rem'
              }}>Personal Information</h3>
            </div>

            {/* Grid Container */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(1, 1fr)',
              gap: '1.5rem'
            }}>
              {/* Full Name */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Full Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                  placeholder="Enter your full name"
                />
              </div>

              {/* Email */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Email Address *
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

              {/* ID Number */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  ID Number *
                </label>
                <input
                  id="idNumber"
                  name="idNumber"
                  type="text"
                  required
                  value={formData.idNumber}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                  placeholder="Enter your ID number"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Phone Number *
                </label>
                <input
                  id="contactInfo"
                  name="contactInfo"
                  type="tel"
                  required
                  value={formData.contactInfo}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                  placeholder="Enter your phone number"
                />
              </div>

              {/* Date of Birth */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Date of Birth
                </label>
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                />
              </div>

              {/* Gender */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Gender
                </label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Race */}
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Race
                </label>
                <select
                  id="race"
                  name="race"
                  value={formData.race}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                >
                  <option value="">Select Race</option>
                  <option value="African">Black</option>
                  <option value="Coloured">Coloured</option>
                  <option value="Indian">Indian</option>
                  <option value="White">White</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Address */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: '#243b53',
                  marginBottom: '0.25rem'
                }}>
                  Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  value={formData.address}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid #bcccdc',
                    borderRadius: '0.5rem',
                    fontSize: '1rem',
                    resize: 'vertical',
                    backgroundColor: 'rgba(255, 255, 255, 0.95)'
                  }}
                  placeholder="Enter your full address"
                />
              </div>

              {/* Additional Information Header */}
              <div style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                <h3 style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#0a1929',
                  marginBottom: '1rem'
                }}>Additional Information</h3>
              </div>

              {/* Disability Status */}
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  id="disabilityStatus"
                  name="disabilityStatus"
                  type="checkbox"
                  checked={formData.disabilityStatus}
                  onChange={handleChange}
                  style={{
                    height: '1rem',
                    width: '1rem',
                    color: '#334e68',
                    marginRight: '0.5rem'
                  }}
                />
                <label style={{ fontSize: '0.875rem', color: '#243b53' }}>
                  I have a disability
                </label>
              </div>

              {/* Bursary Required */}
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <input
                  id="bursaryRequired"
                  name="bursaryRequired"
                  type="checkbox"
                  checked={formData.bursaryRequired}
                  onChange={handleChange}
                  style={{
                    height: '1rem',
                    width: '1rem',
                    color: '#334e68',
                    marginRight: '0.5rem'
                  }}
                />
                <label style={{ fontSize: '0.875rem', color: '#243b53' }}>
                  I require a bursary
                </label>
              </div>
            </div>

            {/* Password Section */}
            <div style={{ borderTop: '1px solid #d9e2ec', paddingTop: '1.5rem' }}>
              <h3 style={{
                fontSize: '1.125rem',
                fontWeight: '600',
                color: '#0a1929',
                marginBottom: '1rem'
              }}>Account Security</h3>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(1, 1fr)',
                gap: '1.5rem'
              }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#243b53',
                    marginBottom: '0.25rem'
                  }}>
                    Password *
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
                    placeholder="Create a password"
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
                    Confirm Password *
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      border: '1px solid #bcccdc',
                      borderRadius: '0.5rem',
                      fontSize: '1rem',
                      backgroundColor: 'rgba(255, 255, 255, 0.95)'
                    }}
                    placeholder="Confirm your password"
                  />
                </div>
              </div>
            </div>

            {/* Terms Agreement */}
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <input
                id="terms"
                name="terms"
                type="checkbox"
                required
                style={{
                  height: '1rem',
                  width: '1rem',
                  color: '#334e68',
                  marginRight: '0.5rem'
                }}
              />
              <label style={{ fontSize: '0.875rem', color: '#243b53' }}>
                I agree to the{' '}
                <Link to="/terms" style={{ color: '#334e68', textDecoration: 'none' }}>
                  Terms and Conditions
                </Link>
              </label>
            </div>

            {/* Submit Button */}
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
              {loading ? 'Creating account...' : 'Create Student Account'}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <p style={{ color: '#486581' }}>
              Already have an account?{' '}
              <Link
                to="/login"
                style={{
                  color: '#334e68',
                  fontWeight: '500',
                  textDecoration: 'none'
                }}
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;