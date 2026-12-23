import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pagirvuApiService } from '../../services/api/pagirvuApiService';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleOAuth2TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleOAuth2Error {
  type?: string;
  message?: string;
}

interface GoogleAccountsIdApi {
  initialize: (options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  disableAutoSelect?: () => void;
  prompt?: () => void;
}

interface GoogleAccountsOAuth2Api {
  initTokenClient: (options: {
    client_id: string;
    scope: string;
    callback: (response: GoogleOAuth2TokenResponse) => void;
    error_callback?: (error: GoogleOAuth2Error) => void;
  }) => {
    requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
        oauth2?: GoogleAccountsOAuth2Api;
      };
    };
  }
}

const GSI_SCRIPT_ID = 'google-identity-services-script';
let gsiLoadPromise: Promise<boolean> | null = null;
let cachedAuthConfigPromise: Promise<{ googleLoginEnabled: boolean; googleClientId: string | null }> | null = null;

function resolveConfiguredClientId(): Promise<string | null> {
  const envClientId = ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_CLIENT_ID ?? '').trim();
  if (envClientId) {
    return Promise.resolve(envClientId);
  }
  if (!cachedAuthConfigPromise) {
    cachedAuthConfigPromise = pagirvuApiService
      .fetchPublicAuthConfig()
      .catch(() => ({ googleLoginEnabled: false, googleClientId: null }));
  }
  return cachedAuthConfigPromise.then((cfg) => (cfg.googleClientId ? cfg.googleClientId.trim() : null));
}

function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  if (window.google?.accounts?.oauth2 || window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve) => {
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (existing.dataset.status === 'error') {
        existing.remove();
      } else {
        existing.addEventListener(
          'load',
          () => resolve(Boolean(window.google?.accounts?.oauth2 || window.google?.accounts?.id)),
          { once: true },
        );
        existing.addEventListener(
          'error',
          () => {
            gsiLoadPromise = null;
            resolve(false);
          },
          { once: true },
        );
        return;
      }
    }

    const script = document.createElement('script');
    script.id = GSI_SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.status = 'loading';
    script.onload = () => {
      script.dataset.status = 'ready';
      resolve(Boolean(window.google?.accounts?.oauth2 || window.google?.accounts?.id));
    };
    script.onerror = () => {
      script.dataset.status = 'error';
      gsiLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

interface GoogleSignInButtonProps {
  mode?: 'signin' | 'signup';
  disabled?: boolean;
  onCredential: (idToken: string) => void | Promise<void>;
  onError?: (message: string) => void;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  mode = 'signin',
  disabled = false,
  onCredential,
  onError,
}) => {
  const { tr } = useLanguage();
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const trRef = useRef(tr);
  trRef.current = tr;

  const [clientId, setClientId] = useState<string | null>(null);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [openingPopup, setOpeningPopup] = useState(false);
  const [setupHintVisible, setSetupHintVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([resolveConfiguredClientId(), loadGoogleIdentityScript()]).then(([resolved]) => {
      if (cancelled) return;
      setClientId(resolved);
      setConfigLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const label =
    mode === 'signup'
      ? tr('Sign up with Google', 'Google மூலம் பதிவு செய்க')
      : tr('Sign in with Google', 'Google மூலம் உள்நுழையவும்');

  const handleGoogleClick = async () => {
    if (disabled || openingPopup) return;
    setSetupHintVisible(false);

    const resolvedClientId = clientId ?? (await resolveConfiguredClientId());
    if (!configLoaded) {
      setClientId(resolvedClientId);
      setConfigLoaded(true);
    }

    if (!resolvedClientId) {
      setSetupHintVisible(true);
      return;
    }

    setOpeningPopup(true);
    const loaded = await loadGoogleIdentityScript();
    const oauth2 = window.google?.accounts?.oauth2;

    if (loaded && oauth2?.initTokenClient) {
      try {
        const tokenClient = oauth2.initTokenClient({
          client_id: resolvedClientId,
          scope: 'openid email profile',
          callback: (resp) => {
            if (resp?.access_token) {
              Promise.resolve(callbackRef.current(`oauth2:${resp.access_token}`)).finally(() => {
                setOpeningPopup(false);
              });
              return;
            }
            setOpeningPopup(false);
            if (resp?.error && resp.error !== 'popup_closed_by_user' && resp.error !== 'access_denied') {
              onErrorRef.current?.(
                trRef.current(
                  'Google Sign-In did not return a valid session. Please try again.',
                  'Google Sign-In அமர்வு பெறப்படவில்லை. மீண்டும் முயற்சிக்கவும்.',
                ),
              );
            }
          },
          error_callback: (err) => {
            setOpeningPopup(false);
            if (err?.type === 'popup_failed_to_open') {
              onErrorRef.current?.(
                trRef.current(
                  'Google popup was blocked by the browser. Please allow popups and try again.',
                  'உலாவியால் Google popup தடுக்கப்பட்டது. Popups அனுமதித்து மீண்டும் முயற்சிக்கவும்.',
                ),
              );
            } else if (err?.type && err.type !== 'popup_closed') {
              onErrorRef.current?.(
                trRef.current(
                  'Google Sign-In could not be completed. Please try again.',
                  'Google Sign-In முடிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
                ),
              );
            }
          },
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
        return;
      } catch {
        // Fallback below if initTokenClient fails unexpectedly
      }
    }

    const gsi = window.google?.accounts?.id;
    if (loaded && gsi?.prompt) {
      gsi.initialize({
        client_id: resolvedClientId,
        callback: (resp) => {
          setOpeningPopup(false);
          if (resp?.credential) {
            void callbackRef.current(resp.credential);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      gsi.prompt();
      setOpeningPopup(false);
      return;
    }

    setOpeningPopup(false);
    onErrorRef.current?.(
      trRef.current(
        'Unable to load Google Sign-In script (check internet/ad-blocker) or sign in with Email + Password below.',
        'Google Sign-In ஏற்ற முடியவில்லை (internet/ad-blocker சரிபார்க்கவும்) அல்லது Email + Password மூலம் உள்நுழையலாம்.',
      ),
    );
  };

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        disabled={disabled || openingPopup}
        onClick={() => void handleGoogleClick()}
        className="flex min-h-[46px] w-full items-center justify-center gap-3 rounded-lg border border-[#EAEFED] bg-white px-4 py-2.5 text-[15px] font-medium text-[#1F1F1F] shadow-[0_2px_8px_rgba(24,35,41,0.09),0_1px_2px_rgba(24,35,41,0.05)] transition-all hover:bg-[#FCFDFC] hover:shadow-[0_4px_12px_rgba(24,35,41,0.13),0_1px_3px_rgba(24,35,41,0.07)] active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        <span>{openingPopup ? tr('Connecting to Google...', 'Google இணைகிறது...') : label}</span>
      </button>

      {setupHintVisible && !clientId && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {tr(
            'Google Sign-In requires a Google Cloud OAuth Web Client ID in GOOGLE_CLIENT_ID / VITE_GOOGLE_CLIENT_ID. Email + Password login remains active.',
            'Google Sign-In இயக்க Google Cloud OAuth Web Client ID (GOOGLE_CLIENT_ID / VITE_GOOGLE_CLIENT_ID) அமைக்க வேண்டும். Email + Password login எப்போதும் வேலை செய்யும்.',
          )}
        </div>
      )}
    </div>
  );
};
