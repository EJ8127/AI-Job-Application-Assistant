import { renderHook, act } from '@testing-library/react';
import { useIsMobile, useIsTablet, useIsDesktop } from '../../hooks/use-mobile';

describe('Mobile/Tablet/Desktop Detection Hooks', () => {
  const setWindowWidth = (width: number) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
  };

  const fireResizeEvent = () => {
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
  };

  beforeEach(() => {
    setWindowWidth(1024); // Default to desktop
  });

  describe('useIsMobile', () => {
    it('should return true when window width is less than 768px', () => {
      setWindowWidth(767);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(true);
    });

    it('should return false when window width is 768px or more', () => {
      setWindowWidth(768);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(false);
    });

    it('should return false when window width is 1024px', () => {
      setWindowWidth(1024);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(false);
    });

    it('should update when window is resized to mobile size', () => {
      setWindowWidth(1024);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(false);

      setWindowWidth(500);
      fireResizeEvent();
      expect(result.current).toBe(true);
    });

    it('should update when window is resized from mobile to desktop', () => {
      setWindowWidth(500);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(true);

      setWindowWidth(1024);
      fireResizeEvent();
      expect(result.current).toBe(false);
    });

    it('should handle edge case at 767px', () => {
      setWindowWidth(767);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(true);
    });

    it('should handle edge case at 768px', () => {
      setWindowWidth(768);
      const { result } = renderHook(() => useIsMobile());
      expect(result.current).toBe(false);
    });

    it('should cleanup resize listener on unmount', () => {
      const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');
      const { unmount } = renderHook(() => useIsMobile());

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));
      removeEventListenerSpy.mockRestore();
    });
  });

  describe('useIsTablet', () => {
    it('should return true when width is between 768px and 1023px', () => {
      setWindowWidth(800);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(true);
    });

    it('should return true at 768px (lower boundary)', () => {
      setWindowWidth(768);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(true);
    });

    it('should return true at 1023px (upper boundary)', () => {
      setWindowWidth(1023);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(true);
    });

    it('should return false when width is less than 768px', () => {
      setWindowWidth(767);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(false);
    });

    it('should return false when width is 1024px or more', () => {
      setWindowWidth(1024);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(false);
    });

    it('should update when window is resized to tablet size', () => {
      setWindowWidth(1200);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(false);

      setWindowWidth(900);
      fireResizeEvent();
      expect(result.current).toBe(true);
    });

    it('should update when window is resized from tablet to mobile', () => {
      setWindowWidth(900);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(true);

      setWindowWidth(500);
      fireResizeEvent();
      expect(result.current).toBe(false);
    });

    it('should update when window is resized from tablet to desktop', () => {
      setWindowWidth(900);
      const { result } = renderHook(() => useIsTablet());
      expect(result.current).toBe(true);

      setWindowWidth(1200);
      fireResizeEvent();
      expect(result.current).toBe(false);
    });

    it('should cleanup resize listener on unmount', () => {
      const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');
      const { unmount } = renderHook(() => useIsTablet());

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));
      removeEventListenerSpy.mockRestore();
    });
  });

  describe('useIsDesktop', () => {
    it('should return true when width is 1024px or more', () => {
      setWindowWidth(1024);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(true);
    });

    it('should return true at 1024px (boundary)', () => {
      setWindowWidth(1024);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(true);
    });

    it('should return true for large desktop widths', () => {
      setWindowWidth(1920);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(true);
    });

    it('should return false when width is less than 1024px', () => {
      setWindowWidth(1023);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(false);
    });

    it('should return false for tablet sizes', () => {
      setWindowWidth(800);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(false);
    });

    it('should return false for mobile sizes', () => {
      setWindowWidth(500);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(false);
    });

    it('should update when window is resized to desktop size', () => {
      setWindowWidth(500);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(false);

      setWindowWidth(1200);
      fireResizeEvent();
      expect(result.current).toBe(true);
    });

    it('should update when window is resized from desktop to mobile', () => {
      setWindowWidth(1200);
      const { result } = renderHook(() => useIsDesktop());
      expect(result.current).toBe(true);

      setWindowWidth(500);
      fireResizeEvent();
      expect(result.current).toBe(false);
    });

    it('should cleanup resize listener on unmount', () => {
      const removeEventListenerSpy = jest.spyOn(window, 'removeEventListener');
      const { unmount } = renderHook(() => useIsDesktop());

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));
      removeEventListenerSpy.mockRestore();
    });
  });

  describe('Breakpoint boundaries', () => {
    it('should have mutually exclusive states across all hooks', () => {
      // Mobile size
      setWindowWidth(500);
      const mobileResult = renderHook(() => ({
        isMobile: useIsMobile(),
        isTablet: useIsTablet(),
        isDesktop: useIsDesktop(),
      }));
      expect(mobileResult.result.current).toEqual({
        isMobile: true,
        isTablet: false,
        isDesktop: false,
      });
      mobileResult.unmount();

      // Tablet size
      setWindowWidth(900);
      const tabletResult = renderHook(() => ({
        isMobile: useIsMobile(),
        isTablet: useIsTablet(),
        isDesktop: useIsDesktop(),
      }));
      expect(tabletResult.result.current).toEqual({
        isMobile: false,
        isTablet: true,
        isDesktop: false,
      });
      tabletResult.unmount();

      // Desktop size
      setWindowWidth(1200);
      const desktopResult = renderHook(() => ({
        isMobile: useIsMobile(),
        isTablet: useIsTablet(),
        isDesktop: useIsDesktop(),
      }));
      expect(desktopResult.result.current).toEqual({
        isMobile: false,
        isTablet: false,
        isDesktop: true,
      });
      desktopResult.unmount();
    });
  });
});
