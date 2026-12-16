// The only file that names the SDK. Plain JavaScript, so the app's type check never loads the SDK's types (they pull in Node's and change setTimeout's type);
// askclient.d.mts says what it exports. ask.ts imports this file dynamically, which keeps the SDK out of the main chunk.
import Anthropic from '@anthropic-ai/sdk';

export const sender = key => {
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  return (body, onText) => client.messages.stream(body).on('text', onText).finalMessage();
};
