import { normalizeUrl, normalizeDate, normalizeRelationshipStrength } from '../../utils/formatters';

describe('Formatters Utils', () => {
  describe('normalizeUrl', () => {
    it('should return undefined for null, undefined, or empty strings', () => {
      expect(normalizeUrl(null)).toBeUndefined();
      expect(normalizeUrl(undefined)).toBeUndefined();
      expect(normalizeUrl('')).toBeUndefined();
      expect(normalizeUrl('   ')).toBeUndefined();
    });

    it('should return URL as-is if it already has http:// prefix', () => {
      const url = 'http://example.com';
      expect(normalizeUrl(url)).toBe(url);
    });

    it('should return URL as-is if it already has https:// prefix', () => {
      const url = 'https://example.com';
      expect(normalizeUrl(url)).toBe(url);
    });

    it('should add https:// prefix to URLs without protocol', () => {
      expect(normalizeUrl('example.com')).toBe('https://example.com');
      expect(normalizeUrl('www.example.com')).toBe('https://www.example.com');
    });

    it('should trim whitespace before normalizing', () => {
      expect(normalizeUrl('  example.com  ')).toBe('https://example.com');
      expect(normalizeUrl('  https://example.com  ')).toBe('https://example.com');
    });

    it('should be case insensitive for protocol matching', () => {
      expect(normalizeUrl('HTTP://example.com')).toBe('HTTP://example.com');
      expect(normalizeUrl('HTTPS://example.com')).toBe('HTTPS://example.com');
    });
  });

  describe('normalizeDate', () => {
    it('should return undefined for null, undefined, or empty strings', () => {
      expect(normalizeDate(null)).toBeUndefined();
      expect(normalizeDate(undefined)).toBeUndefined();
      expect(normalizeDate('')).toBeUndefined();
      expect(normalizeDate('   ')).toBeUndefined();
    });

    it('should convert valid Date objects to ISO string', () => {
      const date = new Date('2024-01-15T10:30:00.000Z');
      expect(normalizeDate(date)).toBe('2024-01-15T10:30:00.000Z');
    });

    it('should return undefined for invalid Date objects', () => {
      const invalidDate = new Date('invalid');
      expect(normalizeDate(invalidDate)).toBeUndefined();
    });

    it('should handle ISO 8601 date strings with time', () => {
      const dateString = '2024-01-15T10:30:00.000Z';
      expect(normalizeDate(dateString)).toBe('2024-01-15T10:30:00.000Z');
    });

    it('should handle YYYY-MM-DD format dates', () => {
      const dateString = '2024-01-15';
      expect(normalizeDate(dateString)).toBe('2024-01-15T00:00:00.000Z');
    });

    it('should handle various date string formats', () => {
      const result = normalizeDate('January 15, 2024');
      expect(result).toBeDefined();
      expect(new Date(result!).getFullYear()).toBe(2024);
      expect(new Date(result!).getMonth()).toBe(0); // January
      expect(new Date(result!).getDate()).toBe(15);
    });

    it('should return undefined for invalid date strings', () => {
      expect(normalizeDate('not a date')).toBeUndefined();
      expect(normalizeDate('2024-13-45')).toBeUndefined();
    });

    it('should trim whitespace before parsing', () => {
      const result = normalizeDate('  2024-01-15  ');
      expect(result).toBe('2024-01-15T00:00:00.000Z');
    });
  });

  describe('normalizeRelationshipStrength', () => {
    it('should return default value for null or undefined', () => {
      expect(normalizeRelationshipStrength(null)).toBe(50);
      expect(normalizeRelationshipStrength(undefined)).toBe(50);
      expect(normalizeRelationshipStrength('')).toBe(50);
    });

    it('should use custom default value when provided', () => {
      expect(normalizeRelationshipStrength(null, 75)).toBe(75);
      expect(normalizeRelationshipStrength(undefined, 25)).toBe(25);
    });

    it('should return number values as-is if within 0-100 range', () => {
      expect(normalizeRelationshipStrength(0)).toBe(0);
      expect(normalizeRelationshipStrength(50)).toBe(50);
      expect(normalizeRelationshipStrength(100)).toBe(100);
    });

    it('should clamp values below 0 to 0', () => {
      expect(normalizeRelationshipStrength(-10)).toBe(0);
      expect(normalizeRelationshipStrength(-100)).toBe(0);
    });

    it('should clamp values above 100 to 100', () => {
      expect(normalizeRelationshipStrength(110)).toBe(100);
      expect(normalizeRelationshipStrength(200)).toBe(100);
    });

    it('should parse string numbers', () => {
      expect(normalizeRelationshipStrength('50')).toBe(50);
      expect(normalizeRelationshipStrength('0')).toBe(0);
      expect(normalizeRelationshipStrength('100')).toBe(100);
    });

    it('should clamp parsed string numbers', () => {
      expect(normalizeRelationshipStrength('-10')).toBe(0);
      expect(normalizeRelationshipStrength('150')).toBe(100);
    });

    it('should return default for invalid string numbers', () => {
      expect(normalizeRelationshipStrength('invalid')).toBe(50);
      expect(normalizeRelationshipStrength('abc', 75)).toBe(75);
    });

    it('should handle edge case numeric strings', () => {
      expect(normalizeRelationshipStrength('50.5')).toBe(50);
      expect(normalizeRelationshipStrength('99.9')).toBe(99);
    });
  });
});
