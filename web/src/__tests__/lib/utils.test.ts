import { cn } from '../../lib/utils';

describe('Utils Library', () => {
  describe('cn (className merger)', () => {
    it('should merge single class name', () => {
      expect(cn('class1')).toBe('class1');
    });

    it('should merge multiple class names', () => {
      const result = cn('class1', 'class2', 'class3');
      expect(result).toContain('class1');
      expect(result).toContain('class2');
      expect(result).toContain('class3');
    });

    it('should handle conditional class names', () => {
      const isActive = true;
      const isDisabled = false;

      const result = cn(
        'base-class',
        isActive && 'active-class',
        isDisabled && 'disabled-class'
      );

      expect(result).toContain('base-class');
      expect(result).toContain('active-class');
      expect(result).not.toContain('disabled-class');
    });

    it('should handle undefined and null values', () => {
      const result = cn('class1', undefined, null, 'class2');
      expect(result).toContain('class1');
      expect(result).toContain('class2');
    });

    it('should handle empty strings', () => {
      const result = cn('class1', '', 'class2');
      expect(result).toContain('class1');
      expect(result).toContain('class2');
    });

    it('should merge Tailwind conflicting classes correctly', () => {
      // twMerge should keep the last class when there are conflicts
      const result = cn('p-4', 'p-6');
      expect(result).toBe('p-6');
    });

    it('should handle array of classes', () => {
      const result = cn(['class1', 'class2']);
      expect(result).toContain('class1');
      expect(result).toContain('class2');
    });

    it('should handle object notation for conditional classes', () => {
      const result = cn({
        'class1': true,
        'class2': false,
        'class3': true,
      });

      expect(result).toContain('class1');
      expect(result).not.toContain('class2');
      expect(result).toContain('class3');
    });

    it('should handle mixed input types', () => {
      const result = cn(
        'base',
        ['array1', 'array2'],
        { 'obj1': true, 'obj2': false },
        true && 'conditional',
        undefined,
        null
      );

      expect(result).toContain('base');
      expect(result).toContain('array1');
      expect(result).toContain('array2');
      expect(result).toContain('obj1');
      expect(result).not.toContain('obj2');
      expect(result).toContain('conditional');
    });

    it('should return empty string for no arguments', () => {
      expect(cn()).toBe('');
    });

    it('should handle only falsy values', () => {
      const result = cn(false, null, undefined, '');
      expect(result).toBe('');
    });
  });
});
