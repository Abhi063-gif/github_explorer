import { render, screen } from '@testing-library/react';
import App from './App';
import { formatNumber, formatBytes, formatLanguageColor } from './utils/formatters';
import { formatDateForAPI, getDateDaysAgo } from './utils/dateHelpers';

jest.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="mock-line-chart" />,
  Doughnut: () => <div data-testid="mock-doughnut-chart" />,
  Bar: () => <div data-testid="mock-bar-chart" />,
}));

test('renders GitHub Explorer navigation and hero title', () => {
  render(<App />);
  expect(screen.getByText(/Discover Open Source/i)).toBeInTheDocument();
  expect(screen.getAllByText(/GitHub Explorer/i).length).toBeGreaterThan(0);
});

test('formatters handle numbers, bytes, and language colors safely', () => {
  expect(formatNumber(0)).toBe('0');
  expect(formatNumber(1500)).toBe('1.5K');
  expect(formatNumber(2400000)).toBe('2.4M');
  expect(formatNumber(null)).toBe('0');

  expect(formatBytes(512)).toBe('512 KB');
  expect(formatBytes(2048)).toBe('2.0 MB');

  expect(formatLanguageColor('TypeScript')).toBe('#3178c6');
  expect(formatLanguageColor(null)).toBe('#64748b');
});

test('date helpers return ISO YYYY-MM-DD strings', () => {
  expect(formatDateForAPI('2026-05-10T12:00:00Z')).toBe('2026-05-10');
  expect(getDateDaysAgo(7)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
