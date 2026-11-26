import type { NextFunction, Request, Response } from 'express';

import { getEnabledProvider, listEnabledProviders } from '../auth/providers';
import { authService } from '../services/auth.service';

export const getProviders = (_req: Request, res: Response) => {
  res.json(listEnabledProviders());
};

export const getAuthorizeUrl = (req: Request, res: Response) => {
  const providerParam = req.params.provider;
  if (typeof providerParam !== 'string') return res.status(400).json({ error: 'Invalid provider' });

  const provider = getEnabledProvider(providerParam);
  if (!provider) return res.status(404).json({ error: 'Unknown or disabled provider' });

  const { redirectUri, state, codeChallenge } = req.query;
  if (typeof redirectUri !== 'string' || typeof state !== 'string') {
    return res.status(400).json({ error: 'redirectUri and state are required' });
  }

  const params = new URLSearchParams({
    client_id: provider.clientId,
    redirect_uri: redirectUri,
    scope: provider.scope,
    state,
  });
  if (provider.pkce && typeof codeChallenge === 'string') {
    params.set('code_challenge', codeChallenge);
    params.set('code_challenge_method', 'S256');
  }

  res.json({ url: `${provider.authUrl}?${params.toString()}` });
};

export const callback = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, codeVerifier, redirectUri } = req.body ?? {};
    if (typeof code !== 'string' || typeof redirectUri !== 'string') {
      return res.status(400).json({ error: 'code and redirectUri are required' });
    }

    const providerParam = req.params.provider;
    if (typeof providerParam !== 'string') return res.status(400).json({ error: 'Invalid provider' });

    const provider = getEnabledProvider(providerParam);
    if (!provider) return res.status(404).json({ error: 'Unknown or disabled provider' });

    const tokenResponse = await authService.exchangeCode(provider, { code, redirectUri, codeVerifier });
    const accessToken = tokenResponse.access_token;
    if (!accessToken) return res.status(502).json({ error: 'Provider did not return an access token' });

    const profile = await provider.getProfile(accessToken, tokenResponse);
    const user = await authService.upsertUserFromProfile(provider.id, profile);
    const token = authService.issueJwt(user.id);

    res.json({ token, user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName } });
  } catch (err) {
    next(err);
  }
};
