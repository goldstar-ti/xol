import { describe, expect, it } from 'vitest';
import { describe as say } from '../src/lib/helptarget';

describe('label line', () => {
  it('names the control by data-tip first, then aria-label, then its text', () => {
    expect(say({ tip: 'Tip', aria: 'Aria', text: 'Text' }).line).toBe('Tip');
    expect(say({ aria: 'Aria', text: 'Text' }).line).toBe('Aria');
    expect(say({ text: '  Open\n file ' }).line).toBe('Open file');
  });
  it('adds the value, then the shortcut in brackets', () => {
    expect(say({ aria: 'Zoom', value: '125', keys: '.' }).line).toBe('Zoom: 125 (.)');
    expect(say({ tip: 'Wizards', keys: 'w' }).line).toBe('Wizards (w)');
  });
  it('says On and Off for a checkbox', () => {
    expect(say({ aria: 'Vibrate', value: true }).line).toBe('Vibrate: On');
    expect(say({ aria: 'Vibrate', value: false }).line).toBe('Vibrate: Off');
  });
  it('leaves an empty value out', () => {
    expect(say({ aria: 'Name', value: '' }).line).toBe('Name');
    expect(say({ aria: 'Name', value: '  ' }).line).toBe('Name');
    expect(say({ aria: 'Name', value: null }).line).toBe('Name');
  });
  it('gives a credential no value', () => expect(say({ aria: 'Api key', value: 'sk-123', secret: true }).line).toBe('Api key'));
  it('clips a long value', () => expect(say({ aria: 'Json', value: 'x'.repeat(200) }).line).toBe(`Json: ${'x'.repeat(59)}…`));
  it('applies rich help only to a control with a help id', () => {
    expect(say({ aria: 'A', help: 'setting:a' }).rich).toBe(true);
    expect(say({ aria: 'A' }).rich).toBe(false);
  });
});
