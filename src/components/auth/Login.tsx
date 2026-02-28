import React, { useState, useEffect } from 'react';
import { BrandIcon } from '@/components/ui/BrandIcon';
import { supabase } from '@/lib/supabase';
import { checkUsernameAvailability } from '@/lib/data-supabase';

interface LoginProps {
  onLogin: (username: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', fullName: '', username: '' });
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  
  // Missing state definitions
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Auto-suggest logic
  useEffect(() => {
     if (isSignUp && form.fullName && !form.username) {
         const suggested = form.fullName.toLowerCase().replace(/\s+/g, '');
         setForm(prev => ({ ...prev, username: suggested }));
     }
  }, [form.fullName, isSignUp]);

  // Check availability
  useEffect(() => {
      const check = async () => {
          if (!form.username || form.username.length < 3) {
              setUsernameStatus('idle');
              return;
          }
          setUsernameStatus('checking');
          const isAvailable = await checkUsernameAvailability(form.username);
          setUsernameStatus(isAvailable ? 'available' : 'taken');
      };
      
      const timer = setTimeout(check, 500);
      return () => clearTimeout(timer);
  }, [form.username]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    
    if (isSignUp && usernameStatus !== 'available') {
        setError("Please choose a valid & available username.");
        setLoading(false);
        return;
    }

    try {
      if (isSignUp) {
        // SIGN UP
        const { data, error } = await supabase.auth.signUp({
            email: form.email,
            password: form.password,
            options: {
               data: {
                  full_name: form.fullName, // Pass full name to metadata
                  username: form.username   // Pass username to metadata
               }
            }
        });
        if (error) throw error;
        setMessage("Account created! Please check your email to verify.");
        // Should we auto-login? supabase usually logs in if email confirm is off.
        if (data.user) {
            onLogin(data.user.email || "New User");
        }
      } else {
        // SIGN IN
        const { data, error } = await supabase.auth.signInWithPassword({
            email: form.email,
            password: form.password,
        });
        if (error) throw error;
        if (data.user) {
            onLogin(data.user.email || "User");
        }
      }
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
      setLoading(true);
      setError('');
      try {
          const { error } = await supabase.auth.signInWithOAuth({
              provider: provider,
              options: {
                  redirectTo: window.location.origin
              }
          });
          if (error) throw error;
      } catch (err: any) {
          setError(err.message);
          setLoading(false);
      }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-md mx-auto p-6">
       <div className="mb-8 text-center">
            <BrandIcon size={48} className="mx-auto mb-4" />
            <h1 className="font-serif text-3xl mb-2">
                {isSignUp ? 'Join the Studio' : 'Welcome Back'}
            </h1>
            <p className="text-zinc-400 text-sm">
                {isSignUp ? 'Create your professional portfolio.' : 'Manage your comp cards and shoots.'}
            </p>
       </div>

       {message && (
           <div className="bg-green-50 text-green-600 p-4 rounded-xl mb-6 text-sm text-center font-bold">
               {message}
           </div>
       )}

       <div className="w-full">
         <form onSubmit={handleEmailAuth} className="space-y-6">
            {isSignUp && (
              <>
                <input 
                    className="w-full bg-zinc-50 border-none rounded-2xl py-4 px-6 outline-none font-serif text-lg focus:ring-1 focus:ring-black" 
                    placeholder="Full Name (e.g. Jane Doe)" 
                    type="text"
                    required
                    value={form.fullName} 
                    onChange={(e) => setForm({...form, fullName: e.target.value})} 
                />
                
                <div className="relative">
                    <input 
                        className={`w-full bg-zinc-50 border-none rounded-2xl py-4 px-6 outline-none font-mono text-sm focus:ring-1 ${usernameStatus === 'taken' ? 'focus:ring-red-500 ring-1 ring-red-500/20' : 'focus:ring-black'}`} 
                        placeholder="username" 
                        type="text"
                        required
                        value={form.username} 
                        onChange={(e) => setForm({...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, '')})} 
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2">
                        {usernameStatus === 'checking' && <span className="text-zinc-400 text-xs animate-pulse">Checking...</span>}
                        {usernameStatus === 'available' && <span className="text-green-500 text-xs font-bold">Available</span>}
                        {usernameStatus === 'taken' && <span className="text-red-500 text-xs font-bold">Taken</span>}
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-2 ml-2">Your URL: {form.username || 'username'}.poseandpoise.studio</p>
                </div>
              </>
            )}
            <input 
              className="w-full bg-zinc-50 border-none rounded-2xl py-4 px-6 outline-none font-serif text-lg focus:ring-1 focus:ring-black" 
              placeholder="Email" 
              type="email"
              value={form.email} 
              onChange={(e) => setForm({...form, email: e.target.value})} 
            />
            <input 
              type="password" 
              className="w-full bg-zinc-50 border-none rounded-2xl py-4 px-6 outline-none font-serif text-lg focus:ring-1 focus:ring-black" 
              placeholder="Password" 
              value={form.password} 
              onChange={(e) => setForm({...form, password: e.target.value})} 
            />
            
            <div className="flex justify-center">
                <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-black">
                    {isSignUp ? 'Already have an account? Sign In' : 'New here? Create Account'}
                </button>
            </div>

            {error && <p className="text-red-500 text-[10px] font-bold uppercase text-center">{error}</p>}
            
            <button disabled={loading} className="w-full py-5 bg-black text-white rounded-2xl font-bold uppercase tracking-[0.4em] shadow-xl hover:bg-zinc-800 transition-all disabled:opacity-50">
              {loading ? 'Processing...' : (isSignUp ? 'Create Identity' : 'Sign In')}
            </button>
         </form>

         <div className="flex items-center my-6">
            <div className="flex-grow border-t border-zinc-200"></div>
            <span className="flex-shrink mx-4 text-zinc-400 text-sm">Or</span>
            <div className="flex-grow border-t border-zinc-200"></div>
        </div>
        
        <div className="space-y-3">
            <button onClick={() => handleSocialLogin('google')} disabled={loading} className="w-full py-4 bg-white text-black border border-zinc-200 rounded-2xl font-bold shadow-lg hover:bg-zinc-50 transition-all flex items-center justify-center disabled:opacity-50">
                <svg className="w-6 h-6 mr-2" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                <path fill="none" d="M0 0h48v48H0z"></path>
                </svg>
                {isSignUp ? 'Sign up with Google' : 'Sign in with Google'}
            </button>

            <button onClick={() => handleSocialLogin('facebook')} disabled={loading} className="w-full py-4 bg-[#1877F2] text-white rounded-2xl font-bold shadow-lg hover:bg-[#166fe5] transition-all flex items-center justify-center disabled:opacity-50">
                <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 2.848-6.463 6.643-6.463 1.815 0 2.935.14 2.935.14l-.38 4.246h-2.108c-.752 0-1.935.545-1.935 2.15v1.45h4.63l-.706 3.667h-3.924v7.98H9.101z" />
                </svg>
                {isSignUp ? 'Sign up with Facebook' : 'Sign in with Facebook'}
            </button>
        </div>
      </div>
    </div>
  );
};
