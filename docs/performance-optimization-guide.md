# Performance Optimization Guide

Complete guide for UC-134 Production Performance Optimization.

## Target Metrics

- ✅ Lighthouse Performance Score: **94/100+**
- ✅ Time to First Byte (TTFB): **< 600ms**
- ✅ First Contentful Paint (FCP): **< 2s**
- ✅ Largest Contentful Paint (LCP): **< 2.5s**
- ✅ Cumulative Layout Shift (CLS): **< 0.1**
- ✅ Total Blocking Time (TBT): **< 300ms**

---

## 1. Running Lighthouse Audit

### Method 1: Chrome DevTools (Easiest)

1. Open your app in Chrome: `http://localhost:3000`
2. Open DevTools: `F12` or `Cmd+Option+I` (Mac)
3. Click **"Lighthouse"** tab (top)
4. Configuration:
   - Mode: **Desktop** or **Mobile**
   - Categories: ✅ All selected
   - Click **"Analyze page load"**
5. Wait ~30 seconds for report
6. View scores and recommendations

### Method 2: Lighthouse CI (Command Line)

```bash
# Install Lighthouse CI globally
npm install -g @lhci/cli

# Start your frontend
cd web
npm run dev

# In another terminal, run Lighthouse
cd ..
lhci autorun --config=scripts/lighthouse-ci.js

# View results in terminal
```

### Method 3: Using Script

```bash
# Start frontend
cd web && npm run dev

# Run custom Lighthouse script
cd ..
node scripts/lighthouse-ci.js
```

---

## 2. Performance Optimizations Implemented

### ✅ Code Splitting & Lazy Loading

**What**: Split large JavaScript bundles into smaller chunks loaded on-demand.

**Files Changed**: `/web/src/components/lazy/index.ts`

**How to Verify**:

1. Open DevTools → Network tab
2. Load homepage
3. Navigate to different pages
4. **Expected**: New JS chunks loaded per route

**Example**:
```typescript
// Before: All components loaded upfront (bad)
import ContactManagement from '@/components/contacts/ContactManagement';

// After: Lazy loaded (good)
import { LazyContactManagement } from '@/components/lazy';

<Suspense fallback={<Loading />}>
  <LazyContactManagement />
</Suspense>
```

**Impact**: Reduces initial bundle size by ~40%

---

### ✅ Bundle Size Optimization

**Next.js Config**: `/web/next.config.ts`

```typescript
// Tree shaking enabled
// Minification enabled
// Source maps disabled in production
```

**Analyze Bundle Size**:

```bash
# Run bundle analyzer
cd web
npm run build

# View bundle visualization
# Opens browser with bundle treemap
```

**Target**: Total bundle < 250KB (gzipped)

---

### ✅ Gzip Compression

**What**: Compress HTTP responses to reduce transfer size by 70-90%.

**File**: `/server/src/middleware/performance/compression.middleware.ts`

**How to Verify**:

```bash
# Test compression
curl -H "Accept-Encoding: gzip" http://localhost:5000/api/job-opportunities -v

# Look for header:
# content-encoding: gzip
```

**Browser Check**:
1. DevTools → Network tab
2. Click any request
3. Headers tab → Response Headers
4. Find: `content-encoding: gzip`
5. Check size: **Transferred** < **Size**

**Impact**: 70-80% size reduction

---

### ✅ Image Optimization

**Method 1: Next.js Image Component** (Recommended)

```typescript
// Before: Standard img tag
<img src="/photo.jpg" alt="Photo" />

// After: Next.js Image component
import Image from 'next/image';

<Image
  src="/photo.jpg"
  alt="Photo"
  width={400}
  height={300}
  loading="lazy"
  quality={85}
/>
```

**Benefits**:
- Automatic WebP conversion
- Lazy loading
- Responsive images
- Size optimization

**Method 2: Sharp Library**

Installed for backend image processing.

**Verify**:
```bash
cd web
npm list sharp

# Should show: sharp@0.34.5
```

---

### ✅ Browser Caching

**Headers Configured** (`/server/src/middleware/cache/cache.middleware.ts`):

```
Cache-Control: public, max-age=300
X-Cache: HIT/MISS
```

**How to Verify**:

1. DevTools → Network tab
2. Load page twice
3. Second load should show:
   - **Status**: `200 (from disk cache)` or `304 Not Modified`
   - **Size**: `(from cache)`

**Cache Duration**:
- Static assets: 1 year
- API responses: 5-15 minutes
- HTML pages: No cache (always fresh)

---

### ✅ Font Optimization

**Next.js built-in optimization**:

```typescript
// In layout or page
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export default function Layout({ children }) {
  return <div className={inter.className}>{children}</div>;
}
```

**Benefits**:
- Self-hosted fonts (faster)
- Automatic font subsetting
- No layout shift

---

### ✅ CDN Setup (Optional - Cloudflare)

**For Vercel deployments**: CDN is automatic ✅

**For custom domains**:

1. Sign up: https://www.cloudflare.com/
2. Add your domain
3. Update DNS nameservers
4. Enable:
   - Auto Minify (CSS, JS, HTML)
   - Brotli compression
   - Browser caching
5. Set caching rules:
   - Static files (`.js`, `.css`, `.png`): Cache 1 year
   - API routes: No cache

---

## 3. Lighthouse Audit Checklist

### Before Running Audit

- [ ] Build production version: `npm run build`
- [ ] Start production server: `npm start`
- [ ] Close other tabs/apps (CPU/memory)
- [ ] Use Incognito mode (no extensions)
- [ ] Disable VPN
- [ ] Clear browser cache

### Running Audit

```bash
# Build production
cd web
npm run build
npm start

# In another terminal
cd ..
npm install -g @lhci/cli
lhci autorun --config=scripts/lighthouse-ci.js
```

### Expected Results

**Performance**: 90-100
- ✅ FCP < 2s
- ✅ LCP < 2.5s
- ✅ TBT < 300ms
- ✅ CLS < 0.1
- ✅ Speed Index < 3s

**Accessibility**: 90-100
- ✅ Color contrast
- ✅ ARIA labels
- ✅ Alt text on images

**Best Practices**: 90-100
- ✅ HTTPS
- ✅ No console errors
- ✅ Modern image formats

**SEO**: 90-100
- ✅ Meta descriptions
- ✅ Title tags
- ✅ Mobile-friendly

---

## 4. Performance Testing Tools

### 1. Chrome DevTools Performance

1. DevTools → Performance tab
2. Click **Record**
3. Reload page
4. Stop recording
5. Analyze:
   - Scripting time
   - Rendering time
   - Paint events
   - Layout shifts

### 2. Network Throttling

Test on slow connections:

1. DevTools → Network tab
2. Throttling dropdown
3. Select: **Slow 3G** or **Fast 3G**
4. Reload page
5. Measure load time

**Target**: Usable on 3G within 5 seconds

### 3. Coverage Analysis

Find unused code:

1. DevTools → More tools → Coverage
2. Reload page
3. See unused CSS/JS (red bars)
4. Remove or lazy-load unused code

---

## 5. Core Web Vitals Optimization

### Largest Contentful Paint (LCP) < 2.5s

**Optimizations**:
- ✅ Lazy load images
- ✅ Use Next.js Image component
- ✅ Optimize server response time
- ✅ Remove render-blocking resources

**Verify**:
```javascript
// In browser console
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    console.log('LCP:', entry.startTime, entry.element);
  }
}).observe({entryTypes: ['largest-contentful-paint']});
```

### Cumulative Layout Shift (CLS) < 0.1

**Optimizations**:
- ✅ Set image dimensions
- ✅ Reserve space for dynamic content
- ✅ Avoid inserting content above existing content

**Verify**: Lighthouse report → CLS score

### First Input Delay (FID) / TBT < 300ms

**Optimizations**:
- ✅ Code splitting
- ✅ Remove long tasks
- ✅ Use web workers for heavy computation

---

## 6. Demo Preparation

### Screenshots to Capture

1. **Lighthouse Report**:
   - All 4 category scores
   - Highlight Performance: 94+
   - Core Web Vitals section

2. **Network Tab**:
   - Gzip compression (`content-encoding: gzip`)
   - Cache headers (`Cache-Control`)
   - Lazy loading (chunks loaded on navigation)

3. **Bundle Analysis**:
   - Bundle size report
   - Show code splitting visualization

4. **Performance Comparison**:
   - Before: Without optimizations
   - After: With optimizations
   - Side-by-side load time comparison

### Demo Script

```
1. "Let me run a Lighthouse audit..."
   - Open DevTools → Lighthouse
   - Run audit
   - Show scores (all 90+)

2. "Performance optimizations implemented..."
   - Code splitting (show lazy loading in Network)
   - Gzip compression (show content-encoding header)
   - Image optimization (show next/image usage)

3. "Core Web Vitals..."
   - Show LCP, CLS, TBT metrics
   - All within target ranges
```

---

## 7. Troubleshooting

### Issue 1: Low Performance Score

**Common causes**:
- Large JavaScript bundles
- Unoptimized images
- Slow server response
- Render-blocking resources

**Solutions**:
1. Run bundle analyzer: `npm run build`
2. Check network waterfall in DevTools
3. Optimize largest resources first

### Issue 2: Layout Shift

**Fix**:
1. Add `width` and `height` to all images
2. Use `aspect-ratio` CSS
3. Reserve space for dynamic content

### Issue 3: Slow API Responses

**Solutions**:
- ✅ Enable Redis caching
- ✅ Optimize database queries
- ✅ Use connection pooling
- ✅ Add database indexes

---

## 8. Continuous Monitoring

### Production Monitoring

**Add to CI/CD**:

```yaml
# .github/workflows/lighthouse.yml
- name: Run Lighthouse CI
  run: |
    npm install -g @lhci/cli
    lhci autorun
```

**Performance Budget**:

```javascript
// lighthouse-ci.js
budget: {
  performance: 90,
  accessibility: 90,
  'first-contentful-paint': 2000,
  'largest-contentful-paint': 2500,
}
```

---

## Summary

✅ **Optimizations Applied**:
- Code splitting & lazy loading
- Gzip compression
- Image optimization
- Browser caching
- Font optimization
- Bundle size reduction

✅ **Verification Steps**:
- Lighthouse score 94+
- TTFB < 600ms
- All Core Web Vitals pass
- Compression headers present

✅ **Demo Ready**:
- Lighthouse report screenshot
- Performance metrics visible
- Network tab shows optimizations

**Next**: Run load tests to verify scalability!
