import { useAuth } from '../../context/authContext';

export default function Header({ onMenuClick }) {
  const { user } = useAuth();
  
  // Get user's full name (check different possible property names)
  const getUserFullName = () => {
    if (!user) return 'Guest';
    
    // Check multiple possible property names for name
    if (user.name) return user.name;
    if (user.Name) return user.Name;
    if (user.fullName) return user.fullName;
    if (user.FullName) return user.FullName;
    
    return 'Student';
  };
  
  // Get user role for display (optional)
  const getUserRole = () => {
    if (!user) return 'Guest';
    
    if (user.role) return user.role.charAt(0).toUpperCase() + user.role.slice(1);
    if (user.Role) return user.Role.charAt(0).toUpperCase() + user.Role.slice(1);
    if (user.userType) return user.userType.charAt(0).toUpperCase() + user.userType.slice(1);
    
    return 'User';
  };

  // Get user email
  const getUserEmail = () => {
    if (!user) return 'Not logged in';
    return user.email || user.Email || 'No email';
  };

  // Get user initials for avatar
  const getUserInitials = () => {
    if (!user) return 'U';
    
    const name = user.name || user.Name || user.email || '';
    if (name.includes(' ')) {
      return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    }
    return name.charAt(0).toUpperCase();
  };

  return (
    <header className="bg-white shadow-sm border-b border-navy-100">
      <div className="flex items-center justify-between px-6 py-4">
        {/* LEFT SIDE: Student Name */}
        <div className="flex items-center space-x-4">
          {/* Hamburger menu for mobile */}
          <button 
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-md text-navy-600 hover:bg-navy-50"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          
          {/* Student Name Display */}
          <div className="flex items-center space-x-3">
            {/* Avatar/Initials */}
            <span className="text-white font-medium">{getUserInitials()}</span>
            
            
            {/* Name and Role */}
            <div>
              <h1 className="text-lg font-semibold text-navy-800">
                {getUserFullName()}
              </h1>

            </div>
          </div>
        </div>
        
        {/* RIGHT SIDE: Email/Status */}
        <div className="flex items-center space-x-4">
          <div className="text-right hidden md:block">
            <p className="text-sm font-medium text-navy-700">
              {getUserEmail()}
            </p>
            <p className="text-xs text-navy-500">
              Currently Active
            </p>
          </div>
          
          {/* Avatar for desktop (smaller) */}
          <div className="w-8 h-8 bg-navy-600 rounded-full flex items-center justify-center sm:hidden md:flex">
            <span className="text-white font-medium text-sm">
              {getUserInitials()}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}