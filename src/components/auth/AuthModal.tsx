import React, { useState } from 'react';
import { UserProfile } from '../../types';
import { storageService } from '../../services/storageService';
import { geoService } from '../../services/geoService';
import { soundService } from '../../services/soundService';
import { adminService, PRIMARY_ADMIN_EMAIL } from '../../services/adminService';
import { auth, googleProvider, syncUserToFirestore } from '../../services/firebase';
import { signInWithPopup } from 'firebase/auth';
import confetti from 'canvas-confetti';
import {
  X,
  Mail,
  Lock,
  User,
  Globe,
  ArrowRight,
  ShieldCheck,
  Gift,
  CheckCircle2,
  Smartphone
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signin' | 'signup';
  onClose: () => void;
  onSuccess: (profile: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'signup',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const geo = geoService.getGeoInfo();

  // Form fields
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState(''); // Email or phone number
  const [secondaryContact, setSecondaryContact] = useState(''); // Optional phone or email
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  // Country is locked to IP-detected country per platform security rules
  const country = geo.countryName;
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFinishAuth = (authRecord: any, isNewSignup: boolean) => {
    const existingProfile = storageService.getProfile();

    let starterCoins = authRecord.coinsBalance;
    if (isNewSignup) {
      starterCoins = 50; // Sign-up bonus is 50 coins
      if (referralCode.trim()) {
        starterCoins += 50;
      }
    }

    const updatedProfile: UserProfile = {
      ...existingProfile,
      id: authRecord.id,
      name: authRecord.name,
      email: authRecord.email,
      phone: authRecord.phone || existingProfile.phone,
      role: authRecord.role,
      status: authRecord.status,
      country: authRecord.country || country,
      coinsBalance: starterCoins,
      lifetimeCoinsEarned: isNewSignup ? starterCoins : authRecord.lifetimeCoinsEarned,
      lifetimeCashWithdrawn: authRecord.lifetimeCashWithdrawn,
    };

    // Save to localStorage & update in-memory singleton
    try {
      localStorage.setItem('bear_profile', JSON.stringify(updatedProfile));
      localStorage.setItem('bear_user_profile', JSON.stringify(updatedProfile));
      localStorage.setItem('bear_user_auth_status', 'authenticated');
    } catch {
      // Ignored
    }
    storageService.updateProfile(updatedProfile);

    // Sync user data to Firebase Firestore
    syncUserToFirestore({
      ...updatedProfile,
      role: updatedProfile.role || 'USER',
    });

    soundService.playSuccess();
    confetti({
      particleCount: 75,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#D9822B', '#E09F3E', '#2D4739', '#FAF7F2'],
    });

    onSuccess(updatedProfile);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanId = identifier.trim();
    if (!cleanId) {
      setError('Please enter your phone number or email address.');
      return;
    }

    const isEmail = cleanId.includes('@');
    const isPhone = /^[+]?[0-9\s-]{6,16}$/.test(cleanId);

    if (!isEmail && !isPhone) {
      setError('Please provide a valid email address or phone number (e.g. 67X XXX XXX or name@example.com).');
      return;
    }

    if (mode === 'signup' && !name.trim()) {
      setError('Please provide your full name or nickname.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (isEmail && mode === 'signup' && cleanId.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
      setError('This address is reserved for the system administrator. Please switch to "Sign In" with your administrator credentials.');
      return;
    }

    // Determine optional secondary contact
    const cleanSec = secondaryContact.trim();
    let phoneInput: string | undefined = undefined;
    let emailInput: string | undefined = undefined;

    if (isPhone) {
      phoneInput = cleanId;
      if (cleanSec.includes('@')) {
        emailInput = cleanSec;
      }
    } else {
      emailInput = cleanId;
      if (/^[+]?[0-9\s-]{6,16}$/.test(cleanSec)) {
        phoneInput = cleanSec;
      }
    }

    setLoading(true);

    setTimeout(() => {
      // Authenticate against authoritative database to determine user role & profile
      const authResult = adminService.authenticateUser(
        cleanId,
        password,
        name.trim() || undefined,
        country,
        false,
        phoneInput,
        emailInput
      );

      if (!authResult.success || !authResult.user) {
        setLoading(false);
        setError(authResult.error || 'Authentication failed. Please verify your credentials.');
        return;
      }

      setLoading(false);
      handleFinishAuth(authResult.user, mode === 'signup');
    }, 400);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const gUser = cred.user;
      if (!gUser.email) {
        throw new Error('Could not retrieve email from Google login.');
      }

      const authResult = adminService.authenticateUser(
        gUser.email,
        undefined,
        gUser.displayName || undefined,
        country,
        true // isGoogleAuth
      );

      if (!authResult.success || !authResult.user) {
        throw new Error(authResult.error || 'Authentication rejected.');
      }

      setLoading(false);
      handleFinishAuth(authResult.user, false);
    } catch (err: any) {
      setLoading(false);
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(err.message || 'Firebase Google authentication encountered an issue.');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-[#FAF7F2] max-w-md w-full rounded-3xl shadow-2xl border border-[#E4DDD2] overflow-hidden flex flex-col">
        {/* Modal Top Bar */}
        <div className="px-6 py-4 bg-white border-b border-[#EAE3D6] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#FAF0E1] text-lg flex items-center justify-center">
              🐻
            </span>
            <div className="text-left">
              <h3 className="font-display font-bold text-base text-[#23382D]">
                {mode === 'signup' ? 'Create Your Bear Money Account' : 'Welcome Back'}
              </h3>
              <p className="text-[11px] text-[#7A7167]">
                {mode === 'signup'
                  ? 'Get 50 Honey Coins starter bonus upon registration'
                  : 'Sign in to access your earnings dashboard'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7C746B] hover:text-[#2C2825] hover:bg-[#F2ECE1] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="p-2 bg-[#F2ECE1] flex border-b border-[#E3DBD0]">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              mode === 'signup'
                ? 'bg-white text-[#23382D] shadow-xs'
                : 'text-[#6A6258] hover:text-[#23382D]'
            }`}
          >
            Create Account (Sign Up)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              mode === 'signin'
                ? 'bg-white text-[#23382D] shadow-xs'
                : 'text-[#6A6258] hover:text-[#23382D]'
            }`}
          >
            Sign In
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-white">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {mode === 'signup' && (
            <div className="p-2.5 rounded-xl bg-[#FFF9EE] border border-[#E8CD96] flex items-center gap-2 text-xs text-[#8A631E]">
              <Gift className="w-4 h-4 shrink-0 text-[#D9822B]" />
              <span><strong>+50 Honey Coins Sign-Up Bonus</strong> will be added to your balance immediately!</span>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                Full Name / Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Maya Lin"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#D5CBBF] focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                  required={mode === 'signup'}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#4A4239] mb-1">
              Email Address or Phone Number
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
              <input
                type="text"
                placeholder="e.g. you@domain.com or 67X XXX XXX"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#D5CBBF] focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                required
              />
            </div>
            <p className="text-[10px] text-[#8C8379] mt-1">
              Sign up or log in with your phone number or email address.
            </p>
          </div>

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                Secondary Contact <span className="font-normal text-[#8C8379]">(Optional — Add both to your account)</span>
              </label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Optional phone or email address"
                  value={secondaryContact}
                  onChange={(e) => setSecondaryContact(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#D5CBBF] focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#4A4239] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
              <input
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#D5CBBF] focus:outline-none focus:ring-2 focus:ring-[#2D4739]"
                required
              />
            </div>
          </div>

          {mode === 'signup' && (
            <>
              {/* Country is strictly locked to IP-detected location per user prompt */}
              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  Account Currency
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-[#8C8379] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={`${geo.currency} (${geo.currencySymbol})`}
                    readOnly
                    disabled
                    aria-readonly="true"
                    className="w-full pl-9 pr-24 py-2 text-xs rounded-xl border border-[#D5CBBF] bg-[#F7F3EC] text-[#2C2825] font-semibold cursor-not-allowed select-none"
                  />
                  <span className="absolute right-2.5 top-2 text-[10px] font-semibold text-[#2D4739] bg-[#E8F0EA] px-2 py-0.5 rounded-full border border-emerald-200">
                    Auto-assigned
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4A4239] mb-1">
                  Referral / Invitation Code <span className="font-normal text-[#8C8379]">(Optional)</span>
                </label>
                <div className="relative">
                  <Gift className="w-4 h-4 text-[#D9822B] absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="e.g. BEAR-7729"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#D5CBBF] focus:outline-none focus:ring-2 focus:ring-[#2D4739] font-mono"
                  />
                </div>
                <p className="text-[10px] text-[#8A631E] mt-1">
                  Enter an invite code to claim +50 additional bonus coins!
                </p>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#2D4739] text-[#FAF7F2] font-semibold text-xs hover:bg-[#23382D] active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 mt-2"
          >
            <span>{loading ? 'Authenticating...' : mode === 'signup' ? 'Create Free Account & Claim 50 Coins' : 'Sign In to Dashboard'}</span>
            <ArrowRight className="w-4 h-4 text-[#F4A261]" />
          </button>

          <div className="relative flex items-center justify-center my-3">
            <div className="border-t border-[#E8DFD2] w-full" />
            <span className="bg-white px-2 text-[10px] uppercase font-bold text-[#8C8379] tracking-wider absolute">
              or continue with
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-2.5 px-3 rounded-xl border border-[#DDD5C7] bg-[#FAF7F2] hover:bg-[#F2ECE1] text-[#2C2825] font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Google Account</span>
          </button>
        </form>

        {/* Footer info */}
        <div className="px-6 py-3 bg-[#FAF7F2] border-t border-[#EAE3D6] text-center text-[11px] text-[#7A7167]">
          <span>Protected by Bear Money Automated Fraud Shield · SSL 256-bit Encrypted</span>
        </div>
      </div>
    </div>
  );
};
