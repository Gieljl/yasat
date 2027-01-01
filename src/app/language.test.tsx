import { act, render, screen } from '@testing-library/react';
import { getLanguage, setLanguage, t, translate, useLanguage } from './language';
import nl from './nl';

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('language', () => {
  afterEach(() => act(() => setLanguage('en')));

  it.each(Object.entries(nl))('keeps the values of "%s"', (en, dutch) => {
    expect(placeholders(dutch)).toEqual(placeholders(en));
  });

  it('calls the caller the Yasat-roeper', () => {
    expect(translate('nl', 'Caller: {name}', { name: 'Anna' })).toBe('Yasat-roeper: Anna');
    expect(Object.values(nl).join(' ')).not.toMatch(/beller/i);
  });

  it('switches what is on the screen and remembers the choice', () => {
    const Label = () => {
      useLanguage();
      return <p>{t('Settings')}</p>;
    };
    render(<Label />);
    expect(screen.getByText('Settings')).toBeInTheDocument();
    act(() => setLanguage('nl'));
    expect(screen.getByText('Instellingen')).toBeInTheDocument();
    expect(getLanguage()).toBe('nl');
    expect(localStorage.getItem('language')).toBe('nl');
    expect(document.documentElement.lang).toBe('nl');
  });
});
