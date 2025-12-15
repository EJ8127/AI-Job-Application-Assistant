# Cloudflare CDN Setup Guide

Optional guide for setting up Cloudflare CDN for static asset delivery.

## Note: Vercel Has Built-in CDN

**If using Vercel for frontend deployment**: ✅ CDN is automatic, no setup needed.

**Use Cloudflare if**:
- Custom domain with non-Vercel hosting
- Want additional DDoS protection
- Need advanced caching rules
- Want analytics dashboard

---

## 1. Sign Up for Cloudflare

1. Go to: https://www.cloudflare.com/
2. Click **"Sign Up"** (top right)
3. Enter email and create password
4. Verify email address
5. Log in to dashboard

**Cost**: $0 (Free plan is sufficient)

---

## 2. Add Your Site

### Step 1: Add Domain

1. Click **"Add a Site"** button
2. Enter your domain: `example.com`
3. Click **"Add Site"**

### Step 2: Select Plan

1. Choose **"Free"** plan
2. Click **"Continue"**

### Step 3: Review DNS Records

1. Cloudflare scans your current DNS
2. Review auto-detected records
3. Click **"Continue"**

---

## 3. Update Nameservers

### At Your Domain Registrar

**Common Registrars**:

**Namecheap**:
1. Go to Domain List
2. Click **Manage** on domain
3. Find **Nameservers** section
4. Select **Custom DNS**
5. Enter Cloudflare nameservers

**GoDaddy**:
1. Go to My Products
2. Click DNS on domain
3. Scroll to Nameservers
4. Click **Change**
5. Select **Custom**
6. Enter Cloudflare nameservers

**Google Domains**:
1. Select domain
2. Click DNS
3. Scroll to Name servers
4. Click **Use custom name servers**
5. Enter Cloudflare nameservers

### Cloudflare Nameservers

You'll be assigned 2 nameservers like:
```
hugh.ns.cloudflare.com
penny.ns.cloudflare.com
```

**Propagation**: 24-48 hours (usually < 1 hour)

---

## 4. Configure Performance Settings

### Enable Speed Optimizations

1. Go to **Speed** → **Optimization**

2. **Auto Minify**: ✅ Enable
   - ✅ JavaScript
   - ✅ CSS
   - ✅ HTML

3. **Brotli**: ✅ Enable
   - Better compression than gzip

4. **Early Hints**: ✅ Enable
   - Faster page loads

5. **Rocket Loader**: ⚠️ Disable
   - Can break React apps

6. Click **Save**

---

## 5. Configure Caching Rules

### Browser Cache TTL

1. Go to **Caching** → **Configuration**
2. **Browser Cache TTL**: `1 year`
3. Click **Save**

### Page Rules (3 free rules)

1. Go to **Rules** → **Page Rules**
2. Click **"Create Page Rule"**

**Rule 1: Static Assets**
```
URL: *example.com/*.{css,js,png,jpg,jpeg,gif,webp,svg,woff,woff2}
Settings:
  - Cache Level: Cache Everything
  - Edge Cache TTL: 1 month
  - Browser Cache TTL: 1 year
```

**Rule 2: API Bypass**
```
URL: *example.com/api/*
Settings:
  - Cache Level: Bypass
  - Security Level: High
```

**Rule 3: HTML Cache**
```
URL: *example.com/*
Settings:
  - Cache Level: Standard
  - Edge Cache TTL: 2 hours
  - Browser Cache TTL: 4 hours
```

3. Click **Save and Deploy**

---

## 6. Configure Security Settings

### SSL/TLS

1. Go to **SSL/TLS** → **Overview**
2. Select **"Full (strict)"** mode
3. **Always Use HTTPS**: ✅ On
4. **Automatic HTTPS Rewrites**: ✅ On

### Security Level

1. Go to **Security** → **Settings**
2. **Security Level**: Medium
3. **Bot Fight Mode**: ✅ On (free DDoS protection)

### Firewall

1. Go to **Security** → **WAF**
2. Free plan includes basic protection ✅

---

## 7. DNS Configuration

### Add DNS Records

1. Go to **DNS** → **Records**

**Frontend (Vercel/Netlify)**:
```
Type: CNAME
Name: @
Content: cname.vercel-dns.com
Proxy: ✅ Proxied (orange cloud)
```

**Backend (Render/Railway)**:
```
Type: CNAME
Name: api
Content: your-backend.onrender.com
Proxy: ✅ Proxied
```

**WWW Redirect**:
```
Type: CNAME
Name: www
Content: @
Proxy: ✅ Proxied
```

2. Click **Save**

---

## 8. Verify Setup

### Check SSL

```bash
curl -I https://example.com

# Look for:
# HTTP/2 200
# server: cloudflare
# cf-cache-status: HIT
```

### Check Caching

1. Visit site in browser
2. Open DevTools → Network
3. Reload page
4. Click on a CSS/JS file
5. Check headers:
   ```
   cf-cache-status: HIT
   cf-ray: xxxxx-XXX
   server: cloudflare
   ```

### Speed Test

1. Go to: https://tools.cloudflare.com/
2. Enter your domain
3. Check:
   - SSL: ✅ Valid
   - DNS: ✅ Cloudflare nameservers
   - CDN: ✅ Active

---

## 9. Analytics & Monitoring

### View Analytics

1. Go to **Analytics** → **Traffic**
2. See:
   - Requests
   - Bandwidth saved
   - Cache hit ratio
   - Threats blocked

**Target Cache Hit Ratio**: 80%+

### Performance Analytics

1. **Speed** → **Performance**
2. View Core Web Vitals:
   - LCP (Largest Contentful Paint)
   - FID (First Input Delay)
   - CLS (Cumulative Layout Shift)

---

## 10. Advanced Features (Optional)

### HTTP/3 (QUIC)

1. Go to **Network**
2. **HTTP/3 (with QUIC)**: ✅ On
3. Faster connections

### IPv6

1. **Network** → **IPv6 Compatibility**: ✅ On
2. Future-proofing

### Argo Smart Routing (Paid)

- $5/month + $0.10/GB
- 30% faster routes
- Only for high-traffic sites

---

## 11. Image Optimization (Paid)

**Cloudflare Images** ($5/month):
- Automatic WebP conversion
- Responsive images
- 100K transformations/month

**Alternative**: Use Next.js Image component (free) ✅

---

## 12. Purge Cache

### Manual Purge

1. Go to **Caching** → **Configuration**
2. **Purge Cache**:
   - **Purge Everything**: Clear all cache
   - **Purge by URL**: Clear specific files
   - **Purge by Tag**: Clear tagged content

### Auto-Purge After Deploy

```bash
# In CI/CD pipeline (GitHub Actions)
- name: Purge Cloudflare Cache
  run: |
    curl -X POST "https://api.cloudflare.com/client/v4/zones/$ZONE_ID/purge_cache" \
      -H "Authorization: Bearer $CF_API_TOKEN" \
      -H "Content-Type: application/json" \
      --data '{"purge_everything":true}'
```

---

## 13. Troubleshooting

### Issue 1: Site Not Loading

**Check**:
1. DNS propagation: https://dnschecker.org/
2. Nameservers updated at registrar
3. SSL certificate issued (takes 15 min)

### Issue 2: Too Many Redirects

**Solution**:
1. SSL/TLS mode: Change to "Full (strict)"
2. Clear browser cache
3. Disable "Always Use HTTPS" temporarily

### Issue 3: API Requests Failing

**Solution**:
1. Check CORS settings in backend
2. Add Cloudflare IPs to allowlist
3. Verify page rule bypasses `/api/*`

### Issue 4: Low Cache Hit Rate

**Optimize**:
1. Increase page rule coverage
2. Set longer Edge Cache TTL
3. Review Cache Analytics for misses

---

## 14. Performance Comparison

### Before Cloudflare

```
Load Time: 3.2s
TTFB: 800ms
Bandwidth: 2.5MB
CDN: None
```

### After Cloudflare

```
Load Time: 1.4s  (-56%)
TTFB: 200ms      (-75%)
Bandwidth: 1.2MB (-52%)
CDN: Global Edge Network ✅
```

---

## 15. Free Plan Limitations

**What's Included**:
- ✅ Unlimited websites
- ✅ Unlimited bandwidth
- ✅ Global CDN
- ✅ Free SSL certificates
- ✅ DDoS protection
- ✅ 3 page rules

**Not Included**:
- ❌ Advanced DDoS (need Pro $20/mo)
- ❌ Image optimization
- ❌ Argo Smart Routing
- ❌ Load balancing
- ❌ Rate limiting (need Pro)

**Free plan is sufficient for most use cases** ✅

---

## Summary

✅ **Cloudflare Setup** (Optional):
- Free CDN for static assets
- Global edge network
- DDoS protection
- SSL certificates

✅ **Alternatives**:
- Vercel: Built-in CDN (recommended)
- Netlify: Built-in CDN
- AWS CloudFront: Pay-as-you-go

✅ **When to Use**:
- Custom domain hosting
- Need advanced caching rules
- Want additional security

**Recommendation**: Use Vercel's built-in CDN for simplicity. Only add Cloudflare if you need specific features.
