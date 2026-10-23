let initialization: Promise<void> | undefined;

/** Native account picker returns the same ID-token contract as the web button. */
export async function nativeGoogleCredential(clientId: string): Promise<string> {
  const { SocialLogin } = await import('@capgo/capacitor-social-login');
  initialization ??= SocialLogin.initialize({ google: { webClientId: clientId, mode: 'online' } })
    .catch(error => { initialization = undefined; throw error; });
  await initialization;
  const response = await SocialLogin.login({ provider: 'google', options: {} });
  if (!('idToken' in response.result) || !response.result.idToken) {
    throw new Error('Google did not return an ID token');
  }
  return response.result.idToken;
}
