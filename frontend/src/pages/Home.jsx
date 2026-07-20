import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HiGlobe, HiShieldCheck, HiCurrencyDollar, HiChartBar, HiUsers, HiTrendingUp } from 'react-icons/hi';

const Home = () => {
  const { user } = useAuth();

  const features = [
    { icon: HiGlobe, title: 'Land Registration', desc: 'Register your plantation land with GPS coordinates and satellite verification' },
    { icon: HiShieldCheck, title: 'Government Verified', desc: 'All plantations verified by government admin using satellite imagery' },
    { icon: HiCurrencyDollar, title: 'Credit Marketplace', desc: 'Buy and sell carbon credits in a regulated marketplace' },
    { icon: HiChartBar, title: 'Analytics Dashboard', desc: 'Track your carbon offset with interactive charts and reports' },
    { icon: HiUsers, title: 'Multi-Role System', desc: 'Dedicated interfaces for farmers, companies, and government admin' },
    { icon: HiTrendingUp, title: 'Carbon Offset Certificates', desc: 'Download government-approved carbon offset certificates' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-teal-700 via-emerald-700 to-green-800 text-white overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-emerald-300 rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur rounded-full px-4 py-2 mb-6">
              <HiGlobe className="h-5 w-5 text-emerald-300" />
              <span className="text-sm font-medium">Government Regulated Platform</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Carbon Credit<br />
              <span className="text-emerald-300">Trading Platform</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-200 mb-8 max-w-2xl mx-auto">
              Earn carbon credits by planting trees. Companies can purchase credits to offset carbon emissions. Verified by government satellite imagery.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {user ? (
                <Link to="/dashboard" className="inline-flex items-center justify-center px-8 py-3 bg-white text-teal-700 font-semibold rounded-lg hover:bg-gray-100 transition shadow-lg">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="inline-flex items-center justify-center px-8 py-3 bg-white text-teal-700 font-semibold rounded-lg hover:bg-gray-100 transition shadow-lg">
                    Get Started
                  </Link>
                  <Link to="/login" className="inline-flex items-center justify-center px-8 py-3 border-2 border-white text-white font-semibold rounded-lg hover:bg-white/10 transition">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div><p className="text-3xl font-bold text-teal-700">10K+</p><p className="text-sm text-gray-500 mt-1">Trees Planted</p></div>
            <div><p className="text-3xl font-bold text-emerald-700">500+</p><p className="text-sm text-gray-500 mt-1">Carbon Credits Issued</p></div>
            <div><p className="text-3xl font-bold text-green-700">200+</p><p className="text-sm text-gray-500 mt-1">Active Users</p></div>
            <div><p className="text-3xl font-bold text-teal-600">50+</p><p className="text-sm text-gray-500 mt-1">Companies Onboard</p></div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">How It Works</h2>
          <p className="text-center text-gray-600 mb-12 max-w-2xl mx-auto">Our platform connects tree planters with companies needing carbon offsets, all verified by government authorities.</p>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl p-8 shadow-sm text-center">
              <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-teal-700">1</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Plant Trees & Register</h3>
              <p className="text-gray-600 text-sm">Land owners plant trees and register their land with GPS coordinates and plantation proof</p>
            </div>
            <div className="bg-white rounded-xl p-8 shadow-sm text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-emerald-700">2</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Government Verification</h3>
              <p className="text-gray-600 text-sm">Admin verifies plantation using satellite imagery and issues carbon credits</p>
            </div>
            <div className="bg-white rounded-xl p-8 shadow-sm text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-green-700">3</span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Trade Carbon Credits</h3>
              <p className="text-gray-600 text-sm">Sell credits in the marketplace or companies buy credits to offset their emissions</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Platform Features</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, idx) => (
              <div key={idx} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition group">
                <feature.icon className="h-10 w-10 text-teal-600 mb-4 group-hover:scale-110 transition" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-teal-700 to-emerald-700 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Make a Difference?</h2>
          <p className="text-lg text-teal-100 mb-8">Join the carbon credit ecosystem and help fight climate change</p>
          {!user && (
            <Link to="/register" className="inline-flex items-center px-8 py-3 bg-white text-teal-700 font-semibold rounded-lg hover:bg-gray-100 transition shadow-lg">
              Create Account
            </Link>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-sm">Carbon Credit Trading Platform - Government Regulated Ecosystem</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
