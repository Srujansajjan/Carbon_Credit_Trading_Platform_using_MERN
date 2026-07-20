import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiGlobe, HiMenu, HiX } from 'react-icons/hi';

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  const navLinks = user
    ? user.role === 'admin'
      ? [
          { to: '/admin', label: 'Dashboard' },
          { to: '/admin/submissions', label: 'Submissions' },
          { to: '/admin/users', label: 'Users' },
          { to: '/analytics', label: 'Analytics' },
        ]
      : [
          { to: '/dashboard', label: 'Dashboard' },
          ...(user.role === 'farmer' ? [{ to: '/land-registration', label: 'Register Land' }] : []),
          { to: '/marketplace', label: 'Marketplace' },
          { to: '/wallet', label: 'Wallet' },
          { to: '/analytics', label: 'Analytics' },
        ]
    : [];

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/'} className="flex items-center gap-2">
            <HiGlobe className="h-8 w-8 text-teal-600" />
            <span className="font-bold text-lg text-gray-900 hidden sm:block">CarbonCredit</span>
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link key={link.to} to={link.to}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                  isActive(link.to) ? 'bg-teal-50 text-teal-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}>
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-2">
                  <div className="bg-teal-50 px-3 py-1 rounded-full">
                    <span className="text-sm font-semibold text-teal-700">{user.walletCredits || 0} Credits</span>
                  </div>
                  <span className="text-sm text-gray-600">{user.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                    user.role === 'farmer' ? 'bg-green-100 text-green-800' :
                    user.role === 'company' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                  }`}>{user.role}</span>
                </div>
                <button onClick={handleLogout}
                  className="hidden md:block px-3 py-1.5 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                  Logout
                </button>
              </>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <Link to="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition">Sign In</Link>
                <Link to="/register" className="px-4 py-2 text-sm font-medium bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition">Get Started</Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition">
              {open ? <HiX className="h-6 w-6" /> : <HiMenu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-3 space-y-1">
            {user && (
              <div className="pb-3 mb-3 border-b border-gray-100">
                <p className="text-sm font-medium text-gray-900">{user.name}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
                <p className="text-xs font-semibold text-teal-700 mt-1">{user.walletCredits || 0} Credits</p>
              </div>
            )}
            {navLinks.map((link) => (
              <Link key={link.to} to={link.to} onClick={() => setOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive(link.to) ? 'bg-teal-50 text-teal-700' : 'text-gray-600 hover:bg-gray-50'
                }`}>
                {link.label}
              </Link>
            ))}
            {user ? (
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg">Logout</button>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="block px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg">Sign In</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="block px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50 rounded-lg">Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
