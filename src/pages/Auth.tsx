import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { errorMessage } from '../lib/data';
import { Loader2, AlertCircle } from 'lucide-react';

/** Reads an error that Supabase or Google put in the address after a failed sign-in. */
const redirectError = () => {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const code = query.get('error') ?? hash.get('error');
  if (!code) return undefined;
  const detail = query.get('error_description') ?? hash.get('error_description');
  return detail || 'Sign-in did not finish. Please try again.';
};

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5 md:w-6 md:h-6" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.8-6.8C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
    <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

export const Auth = ({ notice }: { notice?: string }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(redirectError);
  const message = notice ?? error;

  const handleGoogleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        // Lets a refused person pick a different account.
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) {
      setError(errorMessage(error));
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background p-4 py-6 md:py-8">
      <div className="max-w-md w-full border-0 shadow-2xl rounded-2xl md:rounded-3xl p-6 md:p-10 text-center animate-fade-in relative overflow-hidden bg-white">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-secondary/5 rounded-full blur-3xl"></div>

        <div className="relative">
          <h1 className="text-2xl md:text-3xl font-bold mb-2 md:mb-3 tracking-tight text-text">Welcome Back</h1>
          <p className="text-gray-500 mb-6 md:mb-8 text-sm md:text-base">Sign in to access your dashboard</p>

          {message && (
            <div role="alert" className="mb-6 md:mb-8 p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-3">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p className="font-medium text-left min-w-0 break-words">{message}</p>
            </div>
          )}

          <div className="space-y-4 md:space-y-6">
            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-3 md:py-4 px-6 bg-white border border-gray-200 rounded-lg md:rounded-2xl flex items-center justify-center gap-3 md:gap-4 hover:bg-gray-50 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all group scale-100 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="animate-spin text-primary" size={20} aria-label="Loading" />
              ) : (
                <>
                  <GoogleIcon />
                  <span className="font-semibold text-gray-700 group-hover:text-black text-sm md:text-base">Continue with Google</span>
                </>
              )}
            </button>

            <p className="text-xs text-gray-500 font-medium leading-relaxed">
              Only authorized student organization emails can access Fler.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
};
