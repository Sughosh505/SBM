import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Saving } from '../data/saver';
import { SaveButton } from './SaveButton';

const shown = (state: Saving, label?: string) =>
  renderToStaticMarkup(createElement(SaveButton, { state, label, onClick: () => {} })).replace(/<[^>]*>/g, '');

it('says its own words until it is pressed, then that it saves and is saved', () => {
  expect(shown('rest')).toBe('Save');
  expect(shown('rest', 'Use the standard goals')).toBe('Use the standard goals');
  expect(shown('busy', 'Use the standard goals')).toBe('Saving');
  expect(shown('done', 'Use the standard goals')).toBe('Saved');
});
