import axios from 'axios';

export type OAuthProfile = {
  id: string;
  email?: string;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
};

export type TokenResponse = {
  access_token: string;
  id_token?: string;
  [key: string]: unknown;
};

type ProviderDef = {
  name: string;
  authUrl: string;
  tokenUrl: string;
  scope: string;
  pkce: boolean;
  getProfile: (accessToken: string, tokenResponse: TokenResponse) => Promise<OAuthProfile>;
};

export type EnabledProvider = ProviderDef & { id: string; clientId: string; clientSecret: string };

const getJson = async (url: string, accessToken: string, headers: Record<string, string> = {}) => {
  const res = await axios.get(url, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json', ...headers },
  });
  return res.data;
};

const splitName = (full = '') => {
  const [first = '', ...rest] = String(full).trim().split(/\s+/);
  return { firstName: first, lastName: rest.join(' ') };
};

// OIDC estandar (Google): el userinfo endpoint ya trae email_verified.
const oidcUserinfo = (url: string) =>
  async (accessToken: string): Promise<OAuthProfile> => {
    const p = await getJson(url, accessToken);
    return {
      id: String(p.sub),
      email: p.email,
      emailVerified: p.email_verified === true || p.email_verified === 'true',
      firstName: p.given_name || splitName(p.name).firstName,
      lastName: p.family_name || splitName(p.name).lastName,
    };
  };

// Un provider nuevo = una entrada aqui + sus env vars <ID>_CLIENT_ID / <ID>_CLIENT_SECRET.
// Sin esas env vars el provider queda deshabilitado (no aparece en /api/auth/providers).
export const PROVIDERS: Record<string, ProviderDef> = {
  google: {
    name: 'Google',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    scope: 'openid email profile',
    pkce: true,
    getProfile: oidcUserinfo('https://openidconnect.googleapis.com/v1/userinfo'),
  },

  github: {
    name: 'GitHub',
    authUrl: 'https://github.com/login/oauth/authorize',
    tokenUrl: 'https://github.com/login/oauth/access_token',
    scope: 'read:user user:email',
    pkce: false,
    getProfile: async (accessToken) => {
      const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'app-moviles-api' };
      const [user, emails] = await Promise.all([
        getJson('https://api.github.com/user', accessToken, headers),
        getJson('https://api.github.com/user/emails', accessToken, headers),
      ]);
      // El email publico de /user no esta verificado: solo cuenta lo que /user/emails marca verified.
      const verified = (emails as Array<{ email: string; primary: boolean; verified: boolean }>).filter(
        (e) => e.verified,
      );
      const chosen = verified.find((e) => e.primary) || verified[0];
      const { firstName, lastName } = splitName(user.name || user.login);
      return {
        id: String(user.id),
        email: chosen?.email,
        emailVerified: !!chosen,
        firstName,
        lastName,
      };
    },
  },
};

const envKey = (id: string, suffix: string) => `${id.toUpperCase()}_${suffix}`;

// Devuelve el provider con id/clientId/clientSecret resueltos, o null si no existe o no esta configurado.
export const getEnabledProvider = (id: string): EnabledProvider | null => {
  const provider = PROVIDERS[id];
  if (!provider) return null;
  const clientId = process.env[envKey(id, 'CLIENT_ID')];
  const clientSecret = process.env[envKey(id, 'CLIENT_SECRET')];
  if (!clientId || !clientSecret) return null;
  return { id, ...provider, clientId, clientSecret };
};

export const listEnabledProviders = () =>
  Object.keys(PROVIDERS)
    .map(getEnabledProvider)
    .filter((p): p is EnabledProvider => p !== null)
    .map(({ id, name }) => ({ id, name }));
