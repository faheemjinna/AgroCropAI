# Multilingual Support Setup Guide

AgroCropAI now supports **22 Indian languages** for complete multilingual functionality.

## Supported Languages

1. **English** (en) - Default
2. **Hindi** (hi) - हिन्दी
3. **Bengali** (bn) - বাংলা
4. **Telugu** (te) - తెలుగు
5. **Marathi** (mr) - मराठी
6. **Tamil** (ta) - தமிழ்
7. **Gujarati** (gu) - ગુજરાતી
8. **Urdu** (ur) - اردو
9. **Kannada** (kn) - ಕನ್ನಡ
10. **Odia** (or) - ଓଡ଼ିଆ
11. **Malayalam** (ml) - മലയാളം
12. **Punjabi** (pa) - ਪੰਜਾਬੀ
13. **Assamese** (as) - অসমীয়া
14. **Maithili** (mai) - मैथिली
15. **Sanskrit** (sa) - संस्कृतम्
16. **Kashmiri** (ks) - कॉशुर
17. **Nepali** (ne) - नेपाली
18. **Konkani** (kok) - कोंकणी
19. **Sindhi** (sd) - سنڌي
20. **Manipuri** (mni) - ꯃꯤꯇꯩꯂꯣꯟ
21. **Bodo** (brx) - बड़ो
22. **Dogri** (doi) - डोगरी

## How to Use

### Language Switcher

The language switcher is located in the **sidebar footer**. Simply hover over it to see all available languages and click to switch.

### Translation Files

All translations are stored in:
```
frontend/src/i18n/locales/
```

Each language has its own JSON file:
- `en.json` - English (complete)
- `hi.json` - Hindi (complete)
- `bn.json`, `te.json`, etc. - Other languages (need translation)

## Adding Translations

### Current Status

- ✅ **English** - Fully translated
- ✅ **Hindi** - Fully translated
- ⚠️ **Other languages** - Placeholder files created (need translation)

### To Add Translations

1. Open the language file: `frontend/src/i18n/locales/[language-code].json`
2. Translate all values (keep the keys unchanged)
3. Save the file
4. The app will automatically use the new translations

### Example Translation Structure

```json
{
  "common": {
    "welcome": "Welcome",
    "login": "Login"
  },
  "nav": {
    "userProfile": "User Profile",
    "cropRecommendation": "Crop Recommendation"
  }
}
```

## Using Translations in Components

### Basic Usage

```javascript
import { useTranslation } from 'react-i18next';

function MyComponent() {
  const { t } = useTranslation();
  
  return (
    <div>
      <h1>{t('common.welcome')}</h1>
      <button>{t('common.login')}</button>
    </div>
  );
}
```

### With Interpolation

```javascript
{t('welcome.user', { name: userName })}
```

## Components Using Translations

Currently translated:
- ✅ Sidebar navigation
- ✅ Language switcher
- ✅ Crop Recommendation page (partial)
- ⚠️ Other pages need translation updates

## Language Detection

The app automatically:
1. Detects browser language
2. Falls back to English if language not supported
3. Saves language preference in localStorage

## Next Steps

1. **Complete translations** for all 22 languages
2. **Update remaining pages** to use translations:
   - Login.js
   - Signup.js
   - UserProfile.js
   - YieldPrediction.js
   - YieldAnalytics.js
   - PredictiveAnalytics.js
3. **Translate dynamic content** (API responses, crop names, etc.)

## Translation Keys Reference

### Common Keys
- `common.welcome`, `common.login`, `common.signup`, `common.logout`
- `common.email`, `common.password`, `common.submit`, `common.cancel`
- `common.loading`, `common.error`, `common.success`

### Navigation Keys
- `nav.userProfile`
- `nav.cropRecommendation`
- `nav.yieldPrediction`
- `nav.yieldAnalytics`
- `nav.predictiveAnalytics`

### Crop Recommendation Keys
- `cropRecommendation.title`
- `cropRecommendation.subtitle`
- `cropRecommendation.inputParameters`
- `cropRecommendation.nitrogen`, `cropRecommendation.phosphorus`, etc.
- `cropRecommendation.getRecommendations`
- `cropRecommendation.topChoice`, `cropRecommendation.verified`, `cropRecommendation.aiBoosted`

## Notes

- Language preference persists across sessions
- All text should be translatable (avoid hardcoded strings)
- RTL languages (Urdu) will need additional CSS support
- Some languages may need font adjustments

