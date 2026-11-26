import axios from 'axios';
import jwt from 'jsonwebtoken';

import { env } from '../config/env';
import { prisma } from '../lib/prisma';
import type { EnabledProvider, OAuthProfile, TokenResponse } from '../auth/providers';

async function exchangeCode(
  provider: EnabledProvider,
  params: { code: string; redirectUri: string; codeVerifier?: string },
): Promise<TokenResponse> {
  const body: Record<string, string> = {
    client_id: provider.clientId,
    client_secret: provider.clientSecret,
    code: params.code,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code',
  };
  if (provider.pkce && params.codeVerifier) body.code_verifier = params.codeVerifier;

  const res = await axios.post(provider.tokenUrl, body, { headers: { Accept: 'application/json' } });
  return res.data as TokenResponse;
}

async function upsertUserFromProfile(providerId: string, profile: OAuthProfile) {
  if (!profile.email) throw new Error('Provider did not return an email');
  return prisma.user.upsert({
    where: { provider_providerId: { provider: providerId, providerId: profile.id } },
    update: {
      email: profile.email,
      emailVerified: profile.emailVerified,
      firstName: profile.firstName,
      lastName: profile.lastName,
    },
    create: {
      provider: providerId,
      providerId: profile.id,
      email: profile.email,
      emailVerified: profile.emailVerified,
      firstName: profile.firstName,
      lastName: profile.lastName,
    },
  });
}

function issueJwt(userId: string): string {
  return jwt.sign({ sub: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' } as jwt.SignOptions);
}

export const authService = { exchangeCode, upsertUserFromProfile, issueJwt };
