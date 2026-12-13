// The one place the SDK is constructed. It reads credentials from its default chain.
export async function makeClient() {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  return new Anthropic({ maxRetries: 2 });
}
