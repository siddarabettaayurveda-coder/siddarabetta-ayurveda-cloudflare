ಸಿದ್ದರಬೆಟ್ಟ ಆಯುರ್ವೇದ — Cloudflare Workers + Static Assets

ಈ ಪ್ಯಾಕೇಜ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ index.html ಅನ್ನು public/index.html ಆಗಿ ಉಳಿಸಲಾಗಿದೆ. /api/availability API ಅನ್ನು Cloudflare Worker ಮೂಲಕ ನಿರ್ವಹಿಸಲು src/index.js ರಚಿಸಲಾಗಿದೆ. Netlify Blobs ಬದಲಿಗೆ Cloudflare Workers KV ಬಳಸಲಾಗಿದೆ.

ಮುಖ್ಯ ಎಚ್ಚರಿಕೆ:
- ಈಗಿರುವ Netlify Website ಅಥವಾ Netlify Repositoryಯನ್ನು Delete ಮಾಡಬೇಡಿ.
- ಮೊದಲು Cloudflareಯಲ್ಲಿ ಪ್ರತ್ಯೇಕ KV Namespace ರಚಿಸಿ.
- ಈ ಪ್ಯಾಕೇಜ್‌ನ wrangler.jsonc ಫೈಲ್‌ನಲ್ಲಿರುವ REPLACE_WITH_YOUR_KV_NAMESPACE_ID ಜಾಗದಲ್ಲಿ Cloudflare ನೀಡುವ ನಿಜವಾದ KV Namespace ID ಹಾಕಿ.
- ADMIN_PASSWORD ಅನ್ನು Cloudflare Dashboard > Workers & Pages > ನಿಮ್ಮ Worker > Settings > Variables and Secrets ನಲ್ಲಿ Secret ಆಗಿ ಸೇರಿಸಿ. ಕನಿಷ್ಠ 12 ಅಕ್ಷರಗಳ ಬಲವಾದ ಹೊಸ password ಬಳಸಿ. Password ಅನ್ನು HTML ಅಥವಾ GitHub code ಒಳಗೆ ಹಾಕಬೇಡಿ.

GitHub Repositoryಗೆ Upload ಮಾಡುವ ಫೋಲ್ಡರ್ ರಚನೆ:
public/index.html
src/index.js
wrangler.jsonc
package.json
README_CLOUDFLARE_KANNADA.txt

Cloudflare Workers Builds ಸೆಟ್ಟಿಂಗ್:
- Production branch: main (ನಿಮ್ಮ GitHub branch ಬೇರೆ ಇದ್ದರೆ ಅದನ್ನು ಆಯ್ಕೆಮಾಡಿ)
- Build command: npm install
- Deploy command: npx wrangler deploy
- Root directory: /

Deploy ಮಾಡುವ ಮೊದಲು ಕಡ್ಡಾಯವಾಗಿ:
1. Cloudflare Dashboard > Workers & Pages > Storage & databases > KV > Create namespace.
2. Namespace ID ನಕಲಿಸಿ wrangler.jsonc ಒಳಗೆ ಸೇರಿಸಿ.
3. Worker project Variables and Secrets ಒಳಗೆ ADMIN_PASSWORD Secret ಸೇರಿಸಿ.
4. GitHubಗೆ ಮೇಲಿನ ಫೈಲ್ ರಚನೆಯನ್ನು Upload/Commit ಮಾಡಿ.
5. Build ಮತ್ತು Deploy ಯಶಸ್ವಿಯಾದ ನಂತರ /api/availability ತೆರೆಯಿರಿ. JSON response ಬಂದರೆ API ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ.
6. Websiteನಲ್ಲಿ Admin Login, Date/Time Hide/Unhide, UPI controls Save/Reload ಪರೀಕ್ಷಿಸಿ.

KV ಮಾಹಿತಿ:
- ಎಲ್ಲಾ ಗ್ರಾಹಕರ ಪುಟಗಳು ಒಂದೇ KV key ಓದುತ್ತವೆ; Admin Save ಮಾಡಿದ settings ಎಲ್ಲರಿಗೂ ಹಂಚಿಕೊಳ್ಳಲು ಇದನ್ನು ಬಳಸಲಾಗಿದೆ.
- Cloudflare KV ಬದಲಾವಣೆಗಳು ಎಲ್ಲಾ ಪ್ರದೇಶಗಳಿಗೆ ತಲುಪಲು ಸ್ವಲ್ಪ ಸಮಯ (ಕೆಲವೊಮ್ಮೆ ಸುಮಾರು 60 ಸೆಕೆಂಡ್) ತೆಗೆದುಕೊಳ್ಳಬಹುದು.

ಗಮನಿಸಿ: ಈ Worker backend, ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ index.html ಬಳಸುವ /api/availability endpoint ಮತ್ತು ಅದರ save/verify ವಿನ್ಯಾಸಕ್ಕೆ ಹೊಂದುವಂತೆ ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ. Live deploy ಆದ ನಂತರ ನೈಜ Cloudflare accountನಲ್ಲಿ ಪರೀಕ್ಷೆ ಅಗತ್ಯ.
