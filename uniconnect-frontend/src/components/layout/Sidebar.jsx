import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Users,
  Building,
  Settings,
  MessageSquare,
  BarChart,
  Home,
  LogOut,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/authContext';

const Sidebar = ({ isOpen, onClose, userType }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth(); // Get logout function from auth context

  const studentMenu = [
    {
      path: '/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      path: '/profile',
      label: 'My Profile',
      icon: <Users className="w-5 h-5" />,
    },
    {
      path: '/results',
      label: 'My Results',
      icon: <BarChart className="w-5 h-5" />,
    },
    {
      path: '/universities',
      label: 'Browse Universities',
      icon: <Building className="w-5 h-5" />,
    },
    {
      path: '/applications',
      label: 'My Applications',
      icon: <FileText className="w-5 h-5" />,
    },
  ];

  const adminMenu = [
    {
      path: '/admin',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
    },
    {
      path: '/admin/applications',
      label: 'Applications',
      icon: <FileText className="w-5 h-5" />,
    },
    {
      path: '/admin/students',
      label: 'Students',
      icon: <Users className="w-5 h-5" />,
    },
    {
      path: '/admin/universities',
      label: 'Universities',
      icon: <Building className="w-5 h-5" />,
    },
    // {
    //   path: '/admin/messages',
    //   label: 'Messages',
    //   icon: <MessageSquare className="w-5 h-5" />,
    //   badge: true,
    // },
    {
      path: '/admin/reports',
      label: 'Reports & Analytics',
      icon: <BarChart className="w-5 h-5" />,
    },
    // {
    //   path: '/admin/settings',
    //   label: 'Settings',
    //   icon: <Settings className="w-5 h-5" />,
    // },
  ];

  const menuItems = userType === 'admin' ? adminMenu : studentMenu;

  const isActive = (path) => {
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    // If you have a logout function in your auth context
    if (logout) {
      logout();
    } else {
      // Fallback logout logic
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('userType');
    }
    
    // Navigate to login page
    navigate('/login');
    
    // Close sidebar on mobile
    if (window.innerWidth < 1024 && onClose) {
      onClose();
    }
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

  // Get user display name
  const getUserDisplayName = () => {
    if (!user) return userType === 'admin' ? 'Admin' : 'Student';
    
    const name = user.name || user.Name || user.email || '';
    if (name.length > 15) {
      return name.substring(0, 15) + '...';
    }
    return name;
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <div
        className={`
          fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-navy-200
          transform transition-transform duration-300 ease-in-out
          lg:translate-x-0
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          flex flex-col
        `}
      >
        <div className="flex-1 overflow-y-auto">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-navy-100">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-navy-600 rounded-lg flex items-center justify-center">
                <Home className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-navy-900">UniConnect SA</h2>
                <p className="text-xs text-navy-500">
                  {userType === 'admin' ? 'Admin Panel' : 'Student Portal'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="lg:hidden p-2 text-navy-500 hover:text-navy-700 hover:bg-navy-50 rounded-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

        

          {/* Navigation */}
          <nav className="mt-4 px-3">
            <div className="space-y-1">
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => window.innerWidth < 1024 && onClose()}
                  className={`
                    flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all
                    ${
                      isActive(item.path)
                        ? 'bg-navy-50 text-navy-900 border border-navy-200 font-semibold'
                        : 'text-navy-700 hover:bg-navy-50 hover:text-navy-900 hover:font-medium'
                    }
                  `}
                >
                  <div
                    className={`flex items-center justify-center w-8 h-8 mr-3 ${
                      isActive(item.path) ? 'text-navy-700' : 'text-navy-500'
                    }`}
                  >
                    {item.icon}
                  </div>
                  <span className="flex-1">{item.label}</span>

                  {item.badge && (
                    <span className="ml-2 px-2 py-1 text-xs bg-red-500 text-white rounded-full">
                      5
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </nav>
        </div>

        {/* Logout Section - Fixed at bottom */}
        <div className="border-t border-navy-200 p-4">
          <button
            onClick={handleLogout}
            className="flex items-center w-full px-3 py-3 text-sm font-medium rounded-lg transition-all text-red-600 hover:bg-red-50 hover:text-red-700 hover:font-medium"
          >
            <div className="flex items-center justify-center w-8 h-8 mr-3">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="flex-1 text-left">Logout</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;