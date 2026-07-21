import { supabase } from './supabase';

// This file provides backward compatibility with the original @insforge/react API.
// Under the hood it uses Supabase auth.

export const insforge = {
  auth: {
    verifyEmail: async ({ email, otp }: { email: string; otp: string }) => {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'signup',
      });
      if (error) return { data: null, error: { message: error.message } };
      return {
        data: { accessToken: data.session?.access_token ?? null },
        error: null,
      };
    },

    resendVerificationEmail: async ({ email }: { email: string }) => {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
      });
      return { error: error ? { message: error.message } : null };
    },
  },
};
